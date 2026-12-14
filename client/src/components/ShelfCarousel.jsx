import React, { useRef } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';

export default function ShelfCarousel({ title, onTitleClick, children }) {
  const railRef = useRef(null);

  const scrollBy = dir => {
    if (!railRef.current) return;
    const step = Math.max(320, railRef.current.clientWidth * 0.78);
    railRef.current.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <section className="am-shelf">
      <div className="am-shelf-head">
        {onTitleClick ? (
          <button type="button" className="am-shelf-link" onClick={onTitleClick}>
            <span>{title}</span>
            <ChevronRight size={19} strokeWidth={2.5} />
          </button>
        ) : (
          <h2>{title}</h2>
        )}
      </div>

      <div className="am-shelf-wrap">
        <button
          type="button"
          className="am-rail-arrow left"
          onClick={() => scrollBy(-1)}
          aria-label={`Scroll ${title} left`}
        >
          <ChevronLeft size={22} />
        </button>

        <div className="am-shelf-rail" ref={railRef}>
          {children}
        </div>

        <button
          type="button"
          className="am-rail-arrow right"
          onClick={() => scrollBy(1)}
          aria-label={`Scroll ${title} right`}
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </section>
  );
}
