export type Story = { big: string; line: string; days: boolean[]; foot: string };

/** This month so far, as a picture: the number of days trained, then the days. */
export function monthStory(checkins: string[], t: string): Story {
  const key = t.slice(0, 7);
  const came = new Set(checkins.filter((d) => d.startsWith(key)));
  came.add(t);
  const day = Number(t.slice(8, 10));
  const month = new Date(`${t}T12:00:00`).toLocaleDateString("en-IN", { month: "long" });
  return { big: String(came.size), line: `day${came.size === 1 ? "" : "s"} in ${month}`, days: Array.from({ length: day }, (_, i) => came.has(`${key}-${String(i + 1).padStart(2, "0")}`)), foot: "Fitness 7 Gym Unisex, Dharmapuri" };
}

/** The same card on a canvas, 1080 × 1920, for the browser. */
export function drawStory(s: Story): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext("2d")!;
  const f = "system-ui, sans-serif";
  g.fillStyle = "#0f1428";
  g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = "#a5dc3f";
  g.font = `800 51px ${f}`;
  g.fillText("FITNESS 7", 96, 520);
  g.fillStyle = "#fff";
  g.font = `900 384px ${f}`;
  g.fillText(s.big, 80, 890);
  g.font = `700 78px ${f}`;
  g.fillText(s.line, 96, 1010);
  s.days.forEach((on, i) => {
    g.fillStyle = on ? "#a5dc3f" : "rgba(255,255,255,0.1)";
    g.beginPath();
    g.roundRect(96 + (i % 7) * 129, 1100 + Math.floor(i / 7) * 129, 108, 108, 30);
    g.fill();
  });
  g.fillStyle = "rgba(255,255,255,0.75)";
  g.font = `400 45px ${f}`;
  g.fillText(s.foot, 96, 1100 + Math.ceil(s.days.length / 7) * 129 + 90);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/png"));
}
