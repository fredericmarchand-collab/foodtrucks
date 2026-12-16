export function snow(n = 36) {
  const d = document.createElement("div"); d.className = "snow";
  for (let i = 0; i < n; i++) { const s = document.createElement("i"); s.textContent = "❄"; s.style.left = Math.random() * 100 + "%"; s.style.fontSize = 10 + Math.random() * 16 + "px"; s.style.animationDuration = 8 + Math.random() * 12 + "s"; s.style.animationDelay = -Math.random() * 15 + "s"; d.appendChild(s); }
  document.body.appendChild(d);
}
