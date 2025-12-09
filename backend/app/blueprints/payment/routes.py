from flask import Blueprint, request, current_app, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
import stripe
from ...models.payment import StripeSettingsInput
from pydantic import ValidationError
from ...extensions import limiter
from datetime import datetime, timedelta
from bson import ObjectId
import hmac
import hashlib
import json

bp = Blueprint("payment", __name__)

# Define subscription plans with proper pricing
PLANS = [
    {
        "id": "pro_monthly",
        "name": "Pro Monthly",
        "price": 999,  # $9.99 in cents
        "currency": "usd",
        "interval": "month",
        "features": ["Unlimited Prompts", "Priority Support", "Advanced Analytics", "Pro Model Access"]
    },
    {
        "id": "pro_yearly",
        "name": "Pro Yearly",
        "price": 9900,  # $99.00 in cents (saves $20)
        "currency": "usd",
        "interval": "year",
        "features": ["All Monthly Features", "Save $20/year", "Yearly billing discount"]
    },
    {
        "id": "pro_lifetime",
        "name": "Pro Lifetime",
        "price": 29900,  # $299.00 one-time
        "currency": "usd",
        "interval": "lifetime",
        "features": ["One-time payment", "Forever access", "All future features included"]
    }
]

def get_stripe_keys():
    """Fetch Stripe keys from database."""
    settings = current_app.mongo["settings"].find_one({"_id": "stripe"})
    if settings:
        return settings.get("public_key"), settings.get("secret_key"), settings.get("webhook_secret")
    return None, None, None

def init_stripe():
    """Initialize Stripe with secret key from database."""
    _, secret_key, _ = get_stripe_keys()
    if secret_key:
        stripe.api_key = secret_key

def is_admin():
    """Check if current user is an admin."""
    try:
        claims = get_jwt()
        # Check if role claim exists (admin JWT)
        if claims.get("role") == "admin":
            return True
        # Fallback: check identity
        uid = get_jwt_identity()
        if uid == "admin":
            return True
        # Check user document
        if isinstance(uid, str) and ObjectId.is_valid(uid):
            user = current_app.mongo["users"].find_one({"_id": ObjectId(uid)})
            return user and user.get("isAdmin", False)
    except:
        return False
    return False

@bp.before_request
def before_request():
    init_stripe()

@bp.get("/plans")
def get_plans():
    """Return available subscription plans."""
    return jsonify(PLANS)

@bp.get("/public-key")
def get_public_key():
    """Return only the public key for frontend use."""
    pub, _, _ = get_stripe_keys()
    if not pub:
        return {"code": "not_configured", "message": "Stripe not configured"}, 400
    return jsonify({"publicKey": pub})

@bp.get("/settings")
@jwt_required()
def get_settings():
    """Get Stripe settings (admin only)."""
    if not is_admin():
        return {"code": "forbidden", "message": "Admin access required"}, 403
    
    pub, sec, webhook = get_stripe_keys()
    masked_sec = f"sk_...{sec[-4:]}" if sec else None
    masked_webhook = f"whsec_...{webhook[-4:]}" if webhook else None
    return jsonify({
        "publicKey": pub, 
        "secretKey": masked_sec,
        "webhookSecret": masked_webhook,
        "configured": bool(pub and sec)
    })

@bp.post("/settings")
@jwt_required()
def update_settings():
    """Update Stripe settings (admin only)."""
    if not is_admin():
        return {"code": "forbidden", "message": "Admin access required"}, 403
    
    try:
        data = request.get_json()
        # Validate input
        if not data.get("stripe_public_key") or not data.get("stripe_secret_key"):
            return {"code": "bad_request", "message": "Missing public and secret keys"}, 400
        
        # Validate key formats
        pub_key = data.get("stripe_public_key", "").strip()
        sec_key = data.get("stripe_secret_key", "").strip()
        
        if not pub_key.startswith("pk_"):
            return {"code": "bad_request", "message": "Invalid public key format"}, 400
        if not sec_key.startswith("sk_"):
            return {"code": "bad_request", "message": "Invalid secret key format"}, 400
        
        update_data = {
            "public_key": pub_key, 
            "secret_key": sec_key,
            "updated_at": datetime.utcnow()
        }
        
        # Optionally update webhook secret if provided
        webhook_secret = data.get("stripe_webhook_secret", "").strip()
        if webhook_secret:
            if not webhook_secret.startswith("whsec_"):
                return {"code": "bad_request", "message": "Invalid webhook secret format"}, 400
            update_data["webhook_secret"] = webhook_secret
        
        result = current_app.mongo["settings"].update_one(
            {"_id": "stripe"},
            {"$set": update_data},
            upsert=True
        )
        
        current_app.logger.info(f"Stripe settings updated by admin")
        return jsonify({"message": "Stripe settings updated successfully"}), 200
    except Exception as e:
        current_app.logger.error(f"Failed to update settings: {e}")
        return {"code": "error", "message": str(e)}, 500

@bp.get("/subscription-status")
@jwt_required()
def get_subscription_status():
    """Get current user's subscription status."""
    uid = get_jwt_identity()
    
    try:
        if isinstance(uid, str) and ObjectId.is_valid(uid):
            user = current_app.mongo["users"].find_one({"_id": ObjectId(uid)})
        else:
            user = current_app.mongo["users"].find_one({"_id": uid})
        
        if not user:
            return {"code": "not_found", "message": "User not found"}, 404
        
        return jsonify({
            "isPro": user.get("isPro", False),
            "plan": user.get("plan", "free"),
            "stripeCustomerId": user.get("stripeCustomerId"),
            "subscriptionId": user.get("subscriptionId"),
            "subscriptionStatus": user.get("subscriptionStatus", "active"),
            "upgradeDate": user.get("upgradedAt"),
            "currentPeriodEnd": user.get("currentPeriodEnd")
        }), 200
    except Exception as e:
        current_app.logger.error(f"Failed to get subscription status: {e}")
        return {"code": "error", "message": str(e)}, 500

@bp.post("/create-checkout-session")
@jwt_required()
@limiter.limit("10/minute")
def create_checkout_session():
    """Create a Stripe checkout session for subscription."""
    uid = get_jwt_identity()
    data = request.get_json()
    price_id = data.get("priceId")
    
    # Find plan details
    plan = next((p for p in PLANS if p["id"] == price_id), None)
    if not plan:
        return {"code": "bad_request", "message": "Invalid price ID"}, 400

    pub, sec, _ = get_stripe_keys()
    if not sec or not pub:
        return {"code": "server_error", "message": "Stripe not configured"}, 500

    try:
        # For lifetime, use payment mode, for others subscription
        mode = "payment" if plan["interval"] == "lifetime" else "subscription"
        
        origin = request.headers.get("Origin", "http://localhost:3000")
        
        line_item = {
            "price_data": {
                "currency": plan["currency"],
                "product_data": {
                    "name": plan["name"],
                    "description": ", ".join(plan["features"][:2])
                },
                "unit_amount": plan["price"],
            },
            "quantity": 1,
        }
        
        # Add recurring billing for subscription mode
        if mode == "subscription":
            line_item["price_data"]["recurring"] = {
                "interval": "month" if plan["interval"] == "month" else "year"
            }
            
        session = stripe.checkout.Session.create(
            payment_method_types=["card"],
            line_items=[line_item],
            mode=mode,
            success_url=f"{origin}/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{origin}/chat",
            client_reference_id=str(uid),
            metadata={"plan_id": price_id, "userId": str(uid)}
        )
        
        current_app.logger.info(f"Checkout session created for user {uid}, plan {price_id}")
        return jsonify({"sessionId": session.id, "url": session.url}), 200
    except stripe.error.StripeError as e:
        current_app.logger.error(f"Stripe checkout error: {e}")
        return {"code": "stripe_error", "message": str(e)}, 500
    except Exception as e:
        current_app.logger.error(f"Checkout session error: {e}")
        return {"code": "error", "message": str(e)}, 500

@bp.post("/verify-session/<session_id>")
@jwt_required()
def verify_and_process_session(session_id: str):
    """Verify a Stripe checkout session and directly process/update user if payment succeeded."""
    uid = get_jwt_identity()
    _, sec, _ = get_stripe_keys()
    if not sec:
        return {"code": "server_error", "message": "Stripe not configured"}, 500

    try:
        session = stripe.checkout.Session.retrieve(session_id)
        
        # If payment is successful, update the user immediately
        if session.payment_status == 'paid':
            plan_id = session.metadata.get("plan_id", "pro_monthly")
            
            try:
                uid_obj = ObjectId(uid) if ObjectId.is_valid(uid) else uid
                
                # Prepare update data
                update_data = {
                    "isPro": True,
                    "plan": plan_id,
                    "stripeCustomerId": session.customer,
                    "subscriptionStatus": "active",
                    "upgradedAt": datetime.utcnow()
                }
                
                # For recurring subscriptions, add subscription ID
                if session.subscription:
                    update_data["subscriptionId"] = session.subscription
                
                result = current_app.mongo["users"].update_one(
                    {"_id": uid_obj},
                    {"$set": update_data}
                )
                
                current_app.logger.info(f"User {uid} upgraded to {plan_id} via session verification")
            except Exception as e:
                current_app.logger.error(f"Failed to update user {uid}: {e}")
        
        return jsonify({
            "sessionId": session.id,
            "status": session.payment_status,
            "customerId": session.customer,
            "subscriptionId": session.subscription,
            "clientReferenceId": session.client_reference_id,
            "metadata": session.metadata or {},
            "paymentIntent": session.payment_intent
        }), 200
    except stripe.error.InvalidRequestError:
        return {"code": "not_found", "message": "Session not found"}, 404
    except stripe.error.StripeError as e:
        current_app.logger.error(f"Stripe verification error: {e}")
        return {"code": "stripe_error", "message": str(e)}, 500
    except Exception as e:
        current_app.logger.error(f"Session verification error: {e}")
        return {"code": "error", "message": str(e)}, 500

@bp.get("/verify-session/<session_id>")
def verify_session(session_id: str):
    """Verify a Stripe checkout session and return payment status (read-only, no auth required)."""
    _, sec, _ = get_stripe_keys()
    if not sec:
        return {"code": "server_error", "message": "Stripe not configured"}, 500

    try:
        session = stripe.checkout.Session.retrieve(session_id)
        
        return jsonify({
            "sessionId": session.id,
            "status": session.payment_status,
            "customerId": session.customer,
            "subscriptionId": session.subscription,
            "clientReferenceId": session.client_reference_id,
            "metadata": session.metadata or {},
            "paymentIntent": session.payment_intent
        }), 200
    except stripe.error.InvalidRequestError:
        return {"code": "not_found", "message": "Session not found"}, 404
    except stripe.error.StripeError as e:
        current_app.logger.error(f"Stripe verification error: {e}")
        return {"code": "stripe_error", "message": str(e)}, 500
    except Exception as e:
        current_app.logger.error(f"Session verification error: {e}")
        return {"code": "error", "message": str(e)}, 500

@bp.post("/webhook")
def webhook():
    """Handle Stripe webhook events with signature verification."""
    payload = request.get_data()
    sig_header = request.headers.get("Stripe-Signature")
    
    _, _, webhook_secret = get_stripe_keys()
    
    # Verify webhook signature if secret is configured
    if webhook_secret and sig_header:
        try:
            event = stripe.Webhook.construct_event(
                payload, sig_header, webhook_secret
            )
        except stripe.error.SignatureVerificationError as e:
            current_app.logger.error(f"Webhook signature verification failed: {e}")
            return {"error": "Invalid signature"}, 400
        except ValueError as e:
            current_app.logger.error(f"Invalid payload: {e}")
            return {"error": "Invalid payload"}, 400
    else:
        # Fallback without signature verification (development only)
        try:
            event = stripe.Event.construct_from(json.loads(payload.decode("utf-8")), stripe.api_key)
            current_app.logger.warning("Webhook received without signature verification (dev mode)")
        except (ValueError, AttributeError) as e:
            current_app.logger.error(f"Failed to parse webhook: {e}")
            return {"error": "Invalid payload"}, 400

    # Handle successful checkout/payment
    if event.type == "checkout.session.completed":
        session = event.data.object
        uid = session.client_reference_id
        plan_id = session.metadata.get("plan_id", "pro_monthly")
        
        if uid:
            try:
                uid_obj = ObjectId(uid) if ObjectId.is_valid(uid) else uid
                
                # Prepare update data
                update_data = {
                    "isPro": True,
                    "plan": plan_id,
                    "stripeCustomerId": session.customer,
                    "subscriptionStatus": "active",
                    "upgradedAt": datetime.utcnow()
                }
                
                # For recurring subscriptions, add subscription ID and period end
                if session.subscription:
                    update_data["subscriptionId"] = session.subscription
                
                current_app.mongo["users"].update_one(
                    {"_id": uid_obj},
                    {"$set": update_data}
                )
                current_app.logger.info(f"User {uid} upgraded to {plan_id}")
            except Exception as e:
                current_app.logger.error(f"Failed to update user {uid}: {e}")
    
    # Handle payment success (for one-time payments)
    elif event.type == "payment_intent.succeeded":
        pi = event.data.object
        # Check if this is associated with a checkout session
        if pi.metadata.get("plan_id"):
            current_app.logger.info(f"Payment succeeded for plan {pi.metadata.get('plan_id')}")
    
    # Handle subscription updates
    elif event.type == "customer.subscription.updated":
        subscription = event.data.object
        try:
            current_app.mongo["users"].update_one(
                {"subscriptionId": subscription.id},
                {"$set": {
                    "subscriptionStatus": subscription.status,
                    "currentPeriodEnd": datetime.fromtimestamp(subscription.current_period_end)
                }}
            )
        except Exception as e:
            current_app.logger.error(f"Failed to update subscription: {e}")
    
    # Handle subscription cancelled
    elif event.type == "customer.subscription.deleted":
        subscription = event.data.object
        try:
            current_app.mongo["users"].update_one(
                {"subscriptionId": subscription.id},
                {"$set": {
                    "isPro": False,
                    "plan": "free",
                    "subscriptionId": None,
                    "subscriptionStatus": "cancelled"
                }}
            )
            current_app.logger.info(f"Subscription {subscription.id} cancelled")
        except Exception as e:
            current_app.logger.error(f"Failed to cancel subscription: {e}")
    
    return jsonify({"received": True}), 200

