import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getPresentation } from '../../services/presentation';
import type { Presentation } from '../../types/presentation';
import { SlideView } from '../../components/slides/SlideView/SlideView';
import styles from './ViewPage.module.css';

const SLIDE_WIDTH = 1280;
const SLIDE_HEIGHT = 720;
const CONTROLS_HEIGHT = 80;

function computeScale() {
    return Math.min(window.innerWidth / SLIDE_WIDTH, (window.innerHeight - CONTROLS_HEIGHT) / SLIDE_HEIGHT);
}

export function ViewPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [presentation, setPresentation] = useState<Presentation | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [index, setIndex] = useState(0);
    const [scale, setScale] = useState(computeScale);

    useEffect(() => {
        if (!id) return;
        getPresentation(id)
            .then(setPresentation)
            .catch(() => setError('Презентация не найдена'));
    }, [id]);

    const slideCount = presentation?.slides.length ?? 0;
    const goNext = useCallback(() => setIndex(i => Math.min(i + 1, slideCount - 1)), [slideCount]);
    const goPrev = useCallback(() => setIndex(i => Math.max(i - 1, 0)), []);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); goNext(); }
            if (e.key === 'ArrowLeft') goPrev();
            if (e.key === 'Escape') navigate('/');
        };
        const handleResize = () => setScale(computeScale());
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('resize', handleResize);
        };
    }, [goNext, goPrev, navigate]);

    if (error) return <div className={styles.message}>{error}</div>;
    if (!presentation) return <div className={styles.message}>Загрузка…</div>;
    if (slideCount === 0) return <div className={styles.message}>В презентации нет слайдов</div>;

    const slide = presentation.slides[index];

    return (
        <div className={styles.page}>
            <div style={{ width: SLIDE_WIDTH * scale, height: SLIDE_HEIGHT * scale }}>
                <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                    <SlideView slide={slide} preview={false} className="slideView" />
                </div>
            </div>
        </div>
    );
}