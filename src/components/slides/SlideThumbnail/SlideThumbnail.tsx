import type { Slide } from '../../../types/slide';
import { SlideView } from '../SlideView/SlideView';
import styles from './SlideThumbnail.module.css';

const SLIDE_WIDTH = 1280;
const SLIDE_HEIGHT = 720;

type SlideThumbnailProps = {
    slide: Slide | null;
    width?: number;
};

function SlideThumbnail({ slide, width = 160 }: SlideThumbnailProps) {
    const scale = width / SLIDE_WIDTH;
    const height = SLIDE_HEIGHT * scale;

    if (!slide) {
        return <div className={styles.empty} style={{ width, height }}>Нет слайдов</div>;
    }

    return (
        <div className={styles.thumbnail} style={{ width, height }}>
            <div className={styles.inner} style={{ transform: `scale(${scale})` }}>
                <SlideView slide={slide} preview={false} className="slideThumbnail" />
            </div>
        </div>
    );
}

export { SlideThumbnail };
