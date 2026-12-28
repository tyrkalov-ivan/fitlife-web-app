import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';

export default function Slider() {
  const { DATA } = useStore();
  const slides = DATA.reviews || [];
  const [i, setI] = useState(0);

  useEffect(() => {
    if (!slides.length) return;
    const t = setInterval(() => setI(v => (v + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (!slides.length) return null;
  const go = d => setI(v => (v + d + slides.length) % slides.length);

  return (
    <section className="slider card" aria-roledescription="карусель" aria-label="Отзывы участников клуба">
      <blockquote className="slide">
        <p className="slide-text">«{slides[i].text}»</p>
        <footer className="slide-author">{slides[i].name}</footer>
      </blockquote>
      <div className="slider-nav">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => go(-1)} aria-label="Предыдущий отзыв">←</button>
        <div className="slider-dots">
          {slides.map((s, d) => (
            <button key={s.name} type="button" className={`dot${d === i ? ' on' : ''}`} aria-label={`Отзыв ${d + 1}`} onClick={() => setI(d)} />
          ))}
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => go(1)} aria-label="Следующий отзыв">→</button>
      </div>
    </section>
  );
}