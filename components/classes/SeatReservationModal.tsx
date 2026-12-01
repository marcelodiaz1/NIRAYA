'use client';

import { useState } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { YogaClass } from '@/lib/types';
import { useLanguage } from '@/components/LanguageProvider';

interface SeatReservationModalProps {
  yogaClass: YogaClass;
  onClose: () => void;
  onReserved?: (reservedSeats: number) => void;
}

export function SeatReservationModal({
  yogaClass,
  onClose,
  onReserved,
}: SeatReservationModalProps) {
  const { pick } = useLanguage();
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [transferReference, setTransferReference] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const maxSelectable = Math.max(1, yogaClass.spotsLeft);
  const totalAmount = seatsRequested * yogaClass.priceUsd;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.from('seat_reservations').insert({
        class_id: yogaClass.id,
        student_name: studentName.trim(),
        student_email: studentEmail.trim(),
        seats_requested: seatsRequested,
        amount_usd: totalAmount,
        payment_method: paymentMethod,
        transfer_reference: transferReference.trim(),
        notes: notes.trim() || null,
      });

      if (error) throw error;

      setDone(true);
      onReserved?.(seatsRequested);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not save seat reservation.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2118]/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[#DFD5C3] bg-[#F7F3EB] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C5F20]">
              Seat Reservation & Money Transfer
            </span>
            <h3 className="mt-1 text-xl font-bold text-[#2B2118]">{pick(yogaClass.title)}</h3>
            <p className="text-xs text-[#635447]">
              {yogaClass.teacherName} · {yogaClass.spotsLeft} / {yogaClass.maxCapacity} seats available
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#DFD5C3] bg-white px-2.5 py-1 text-xs font-bold text-[#2B2118]"
          >
            ✕
          </button>
        </div>

        {done ? (
          <div className="mt-6 rounded-2xl border border-[#DFD5C3] bg-white p-5 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#A8762E] font-bold text-white">
              ✓
            </div>
            <h4 className="mt-3 text-base font-bold text-[#2B2118]">Transfer Saved & Alert Sent</h4>
            <p className="mt-1 text-xs text-[#635447]">
              Reserved <strong>{seatsRequested}</strong> seat(s) for <strong>${totalAmount}</strong> (Ref:{' '}
              <span className="font-mono">{transferReference}</span>). The teacher has been alerted to verify your transfer.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 rounded-xl bg-[#2B2118] px-5 py-2 text-xs font-semibold text-[#F7F3EB]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {errorMsg && (
              <div className="rounded-xl bg-[#B85D43]/10 px-3.5 py-2 text-xs font-semibold text-[#B85D43]">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">Your Name *</label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">Your Email *</label>
                <input
                  type="email"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">
                  Seats (max {maxSelectable})
                </label>
                <input
                  type="number"
                  min={1}
                  max={maxSelectable}
                  value={seatsRequested}
                  onChange={(e) =>
                    setSeatsRequested(Math.max(1, Math.min(maxSelectable, Number(e.target.value))))
                  }
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">Transfer Amount</label>
                <div className="mt-1 rounded-xl border border-[#DFD5C3] bg-[#F5ECDD] px-3 py-2 text-xs font-bold text-[#2B2118]">
                  ${totalAmount} USD (${yogaClass.priceUsd} × {seatsRequested})
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">Transfer Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="LINE Pay / Mobile Transfer">LINE Pay / Mobile Transfer</option>
                  <option value="Wire / Wise">Wire / Wise</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">
                  Transfer Reference / Last 5 Digits *
                </label>
                <input
                  type="text"
                  required
                  value={transferReference}
                  onChange={(e) => setTransferReference(e.target.value)}
                  placeholder="e.g., TXN-88421"
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">Notes (optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Need a mat rental or special modifications..."
                className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || yogaClass.spotsLeft <= 0}
              className="w-full rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20] disabled:opacity-50"
            >
              {yogaClass.spotsLeft <= 0
                ? 'Class Full'
                : submitting
                  ? 'Saving Transfer...'
                  : `Confirm Transfer & Reserve ${seatsRequested} Seat(s)`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}