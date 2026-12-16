import { useCallback, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { selectActiveSlide } from "../../../store/selectors";
import { setActiveSlide } from "../../../store/slices/viewModelSlice";
import { SlideView } from "../../slides/SlideView/SlideView";
import styles from "./PreviewOverlay.module.css";

function PreviewOverlay() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const presentation = useAppSelector(state => state.presentation);
    const activeSlideId = useAppSelector(state => state.viewModel.activeSlideId);
    const activeSlide = useAppSelector(selectActiveSlide);

    // Возвращаемся туда, откуда пришли (редактор или список).
    // Если просмотр открыли прямой ссылкой, истории нет — уходим в редактор.
    const handleClose = useCallback(() => {
        if (location.key !== "default") navigate(-1);
        else if (presentation) navigate(`/editor/${presentation.id}`);
        else navigate("/");
    }, [location.key, navigate, presentation]);

    const changeSlide = useCallback((direction: number) => {
        if (!presentation) return;
        const currentIndex = presentation.slides.findIndex(slide => slide.id === activeSlideId);
        if (currentIndex === -1) return;
        const nextSlide = presentation.slides[currentIndex + direction];
        if (nextSlide) dispatch(setActiveSlide(nextSlide.id));
    }, [presentation, activeSlideId, dispatch]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                handleClose();
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                changeSlide(1);
            } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                changeSlide(-1);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [handleClose, changeSlide]);

    if (!activeSlide) {
        return (
            <div className={styles.previewOverlay} onClick={handleClose}>
                <div className={styles.emptyState}>Добавьте слайд</div>
            </div>
        );
    }
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    return (
        <div className={styles.previewOverlay} onClick={() => changeSlide(1)}>
            <div
                className={styles.slideContainer}
                style={{ transform: `scale(${scale})` }}
            >
                <SlideView slide={activeSlide} preview={false} className="slideView" />
            </div>
        </div>
    );
}

export { PreviewOverlay };
