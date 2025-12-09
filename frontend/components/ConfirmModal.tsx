'use client'

import React from 'react'

interface ConfirmModalProps {
  isOpen: boolean
  title?: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({ isOpen, title, message, confirmLabel = 'Yes', cancelLabel = 'Cancel', onConfirm, onCancel }: ConfirmModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onCancel} />
      <div className="relative bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl z-10">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-white">{title || 'Confirm'}</h3>
          {message && <p className="text-sm text-slate-400 mt-2">{message}</p>}
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700">{cancelLabel}</button>
          <button onClick={onConfirm} className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-500">{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
