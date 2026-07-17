import React from "react";

const STATUS = [
  "Terbiasa Kuat",
  "Mulai Terbentuk",
  "Butuh Pendampingan",
  "Belum Terbentuk",
];

const COLORS = [
  "success",
  "info",
  "warning",
  "muted",
];

function statusFor(value) {
  if (value >= 40) return STATUS[0];
  if (value >= 15) return STATUS[1];
  if (value > 0) return STATUS[2];
  return STATUS[3];
}

export default function StatusBadge({ value }) {
  const status = statusFor(Number(value));
  const color = COLORS[STATUS.indexOf(status)] || "muted";
  return <span className={`status-badge status-${color}`}>{status}</span>;
}
