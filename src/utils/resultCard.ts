export interface ResultCard { name: string; cls: string; subject: string; topic: string; score: number; total: number }

export async function downloadResultCard(r: ResultCard) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1080;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('This browser cannot create the image.');
  const sky = c.createLinearGradient(0, 0, 0, 1080);
  sky.addColorStop(0, '#BAE6FD'); sky.addColorStop(0.5, '#E0F2FE'); sky.addColorStop(1, '#F0F9FF');
  c.fillStyle = sky; c.fillRect(0, 0, 1080, 1080);
  c.strokeStyle = 'rgba(2,132,199,0.1)';
  for (let i = 0; i <= 1080; i += 54) {
    c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 1080); c.moveTo(0, i); c.lineTo(1080, i); c.stroke();
  }
  c.fillStyle = '#fff';
  for (const [x, y] of [[150, 130], [900, 960]]) {
    for (const [dx, dy, rad] of [[-70, 20, 55], [0, -10, 80], [75, 20, 55]]) {
      c.beginPath(); c.arc(x + dx, y + dy, rad, 0, Math.PI * 2); c.fill();
    }
  }
  c.fillStyle = 'rgba(255,255,255,0.9)';
  c.fillRect(90, 210, 900, 690);

  const pct = r.total ? Math.round((r.score / r.total) * 100) : 0;
  const stars = Math.max(1, Math.round(pct / 20));
  const text = (value: string, y: number, size: number, color = '#0369A1') => {
    c.font = `700 ${size}px "Baloo 2", system-ui, sans-serif`;
    c.fillStyle = color; c.textAlign = 'center';
    c.fillText(value, 540, y, 840);
  };
  text('myDAV', 140, 90, '#0284C7');
  text(r.name, 310, 64);
  text(`Class ${r.cls} · ${r.subject}`, 380, 40, '#334155');
  text(r.topic, 435, 34, '#334155');
  text(`${r.score} / ${r.total}`, 610, 150);
  text(`${pct}%`, 700, 64, '#0284C7');
  text('★'.repeat(stars) + '☆'.repeat(5 - stars), 800, 90, '#F59E0B');
  text('DAV Public School, Khagaul · Practice test', 865, 28, '#475569');

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  if (!blob) throw new Error('Could not create the image.');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'mydav-result.png';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
