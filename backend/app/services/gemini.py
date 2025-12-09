import os
import google.generativeai as genai
import sys
import socket
import time
from typing import Optional

MODEL_MAP = {
    "flash": "gemini-flash-latest",
    "pro": "gemini-pro-latest",
}

def configure():
    from ..config import Config
    api_key = os.environ.get('GEMINI_API_KEY') or Config.GEMINI_API_KEY
    if not api_key:
        err_msg = 'GEMINI_API_KEY not set in environment or config'
        print(f'ERROR: {err_msg}', file=sys.stderr)
        raise RuntimeError(err_msg)
    
    # print(f"DEBUG: Configuring Gemini with API key: {api_key[:5]}...")
    
    # Add proxy configuration if available
    http_proxy = os.environ.get('HTTP_PROXY') or os.environ.get('http_proxy')
    https_proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    
    if http_proxy or https_proxy:
        print(f'INFO: Using proxy configuration', file=sys.stderr)
    
    genai.configure(api_key=api_key)

def test_api_key() -> tuple[bool, str]:
    """Test if API key is valid with a minimal API call.
    Returns: (is_valid, error_message)
    """
    try:
        configure()
        # Make a minimal test call
        model = genai.GenerativeModel('gemini-flash-latest')
        response = model.generate_content("test", 
                                         generation_config={"max_output_tokens": 10})
        return (True, "")
    except Exception as e:
        error_msg = f"{type(e).__name__}: {str(e)}"
        print(f'ERROR: API key test failed: {error_msg}', file=sys.stderr)
        return (False, error_msg)

def build_prompt(title: str, idea_text: str, model: str = 'flash'):
    base_constraints = (
        "CRITICAL INSTRUCTIONS:\n"
        "1. Provide a realistic Feasibility Score (0-100) based on genuine market analysis\n"
        "2. DO NOT use brackets [] or parentheses () in any section headings\n"
        "3. Be honest and critical - identify real challenges and risks\n"
        "4. Base your analysis on real market conditions and competition\n"
        "5. The Feasibility Score should reflect actual viability, not just optimism\n"
        "6. For 'Market Validation' and 'Improvement Suggestions', be CONCISE and COMPACT. Avoid excessive spacing or bullet points if a short paragraph works better.\n"
        "7. For the 'Market Scope' section, provide a detailed text analysis of the business potential, market size, competition, and growth trajectory.\n"
        "Focus on realistic projections and competitive positioning. DO NOT include any JSON data in the visible text.\n"
        "8. CRITICAL: At the very END of your response, after all other sections, output the competitor analysis JSON wrapped in these EXACT delimiters:\n"
        "---COMPETITOR_JSON_START---\n"
        "{\n"
        "    \"competitor_analysis\": {\n"
        "        \"your_business\": {\n"
        "            \"name\": \"Your Startup\",\n"
        "            \"data\": [\n"
        "                {\"year\": \"2024\", \"value\": 0.1},\n"
        "                {\"year\": \"2025\", \"value\": 0.3},\n"
        "                {\"year\": \"2026\", \"value\": 0.8},\n"
        "                {\"year\": \"2027\", \"value\": 1.5},\n"
        "                {\"year\": \"2028\", \"value\": 3.2},\n"
        "                {\"year\": \"2029\", \"value\": 6.5},\n"
        "                {\"year\": \"2030\", \"value\": 12.0}\n"
        "            ]\n"
        "        },\n"
        "        \"competitors\": [\n"
        "            {\n"
        "                \"name\": \"Market Leader (e.g., CompanyX)\",\n"
        "                \"data\": [\n"
        "                    {\"year\": \"2024\", \"value\": 15.0},\n"
        "                    {\"year\": \"2025\", \"value\": 18.0},\n"
        "                    {\"year\": \"2026\", \"value\": 17.5},\n"
        "                    {\"year\": \"2027\", \"value\": 19.0},\n"
        "                    {\"year\": \"2028\", \"value\": 22.0},\n"
        "                    {\"year\": \"2029\", \"value\": 20.0},\n"
        "                    {\"year\": \"2030\", \"value\": 23.0}\n"
        "                ]\n"
        "            },\n"
        "            {\n"
        "                \"name\": \"Growing Competitor (e.g., CompanyY)\",\n"
        "                \"data\": [\n"
        "                    {\"year\": \"2024\", \"value\": 5.0},\n"
        "                    {\"year\": \"2025\", \"value\": 7.0},\n"
        "                    {\"year\": \"2026\", \"value\": 6.5},\n"
        "                    {\"year\": \"2027\", \"value\": 8.0},\n"
        "                    {\"year\": \"2028\", \"value\": 11.0},\n"
        "                    {\"year\": \"2029\", \"value\": 10.0},\n"
        "                    {\"year\": \"2030\", \"value\": 14.0}\n"
        "                ]\n"
        "            }\n"
        "        ]\n"
        "    }\n"
        "}\n"
        "---COMPETITOR_JSON_END---\n"
    )
    
    if model == 'pro':
        return (
            "You are an expert startup analyst with 15+ years of experience in venture capital and market research. "
            "Perform a COMPREHENSIVE, REALISTIC analysis of this startup idea. Be honest and critical.\n\n"
            "Analyze the idea below and provide a detailed response in structured markdown with EXACTLY these sections:\n"
            "# SDG Goals\n"
            "# SWOT Analysis\n"
            "# Market Validation\n"
            "# Competitor Landscape\n"
            "# Feasibility Score\n"
            "# Market Scope\n"
            "# Improvement Suggestions\n"
            "# Actionable Next Steps\n\n"
            f"Title: {title}\n\nIdea: {idea_text}\n\n"
            "ANALYSIS REQUIREMENTS:\n"
            "- Identify REAL competitors and market players\n"
            "- Provide HONEST assessment of challenges and risks\n"
            "- Give a REALISTIC Feasibility Score based on market conditions, competition, and execution difficulty\n"
            "- Use specific examples and data points where possible\n"
            "- Be professional but critical - don't sugarcoat problems\n"
            "- For 'Competitor Landscape', explicitly mention 'Market Leaders' and 'Key Differentiators'\n"
            "- Keep 'Market Validation' and 'Improvement Suggestions' concise and dense to save space\n"
            "- Scores 70-100: Exceptional ideas with clear market need and low barriers\n"
            "- Scores 50-69: Viable but challenging ideas with significant competition\n"
            "- Scores 30-49: High-risk ideas with major obstacles\n"
            "- Scores 0-29: Ideas with fundamental flaws or insurmountable challenges\n\n"
            f"{base_constraints}"
        )
    else:
        # Flash model - concise but still realistic
        return (
            "You are a startup analyst. Provide a quick but REALISTIC analysis of this idea. Be honest about challenges.\n\n"
            "Respond in structured markdown with EXACTLY these sections (NO brackets in headings):\n"
            "# SDG Goals\n"
            "# SWOT Analysis\n"
            "# Market Validation\n"
            "# Competitor Landscape\n"
            "# Feasibility Score\n"
            "# Market Scope\n"
            "# Improvement Suggestions\n"
            "# Actionable Next Steps\n\n"
            f"Title: {title}\n\nIdea: {idea_text}\n\n"
            "REQUIREMENTS:\n"
            "- Be concise but honest - identify real problems\n"
            "- Mention actual competitors if they exist\n"
            "- Give a REALISTIC Feasibility Score (most ideas are 40-70)\n"
            "- Don't be overly optimistic - be truthful about challenges\n"
            "- Use bullet points for clarity but keep them compact\n"
            "- NO brackets [] in section headers\n\n"
            f"{base_constraints}"
        )

def generate_markdown(title: str, idea_text: str, model: str = 'flash') -> str:
    try:
        if os.environ.get('GEMINI_FORCE_FALLBACK') == '1':
            raise RuntimeError('Forced fallback for testing')
        
        configure()
        m = MODEL_MAP.get(model, MODEL_MAP['flash'])
        mdl = genai.GenerativeModel(m)
        resp = mdl.generate_content(build_prompt(title, idea_text, model))
        
        if resp and resp.text:
            return resp.text
        
        raise RuntimeError('No response received from Gemini API')
    except Exception as e:
        error_msg = f"{type(e).__name__}: {str(e)}"
        print(f"Gemini API Error: {error_msg}", file=sys.stderr)
        # Re-raise to let caller handle the error properly
        raise

def stream_markdown(title: str, idea_text: str, model: str = 'flash'):
    try:
        if os.environ.get('GEMINI_FORCE_FALLBACK') == '1':
            raise RuntimeError('Forced fallback for testing')
        
        configure()
        m = MODEL_MAP.get(model, MODEL_MAP['flash'])
        mdl = genai.GenerativeModel(m)
        stream = mdl.generate_content(build_prompt(title, idea_text, model), stream=True)
        buffer = []
        
        for chunk in stream:
            if chunk.text:
                buffer.append(chunk.text)
                yield chunk.text
        
        if hasattr(stream, 'resolve'):
            stream.resolve()
        
        if not buffer:
            raise RuntimeError('No response chunks received from Gemini API')
    except Exception as e:
        error_msg = f"{type(e).__name__}: {str(e)}"
        print(f"Gemini Streaming Error: {error_msg}", file=sys.stderr)
        # Re-raise to let caller handle the error properly
        raise
