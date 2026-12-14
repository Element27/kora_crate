export function WovenDivider() {
  return (
    <div
      aria-hidden="true"
      className="h-2.5 w-full border-y-2 border-border-strong"
      style={{
        backgroundImage:
          "repeating-linear-gradient(90deg, #C24118 0px, #C24118 24px, #F4A922 24px, #F4A922 48px, #1E6B52 48px, #1E6B52 72px, #141829 72px, #141829 96px)",
      }}
    />
  );
}
