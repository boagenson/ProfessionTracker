export function ForeverBadge() {
  return <span className="badge-forever">New in Forever</span>;
}

export function UnverifiedBadge() {
  return (
    <span
      className="badge-unverified"
      title="Not yet checked in game on Forever 1.60 — treat numbers as provisional."
    >
      Unverified
    </span>
  );
}
