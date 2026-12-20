import { useEffect, useRef, useState, createElement, useMemo } from "react";
import { gsap } from "gsap";
import "./TextType.css";

const TextType = ({
  text,
  as: Component = "div",
  pauseDuration = 2200,
  loop = true,
  className = "",
  textColors = [],
  onSentenceComplete,
  startOnVisible = false,
  // Accept legacy typing props without breaking existing call sites
  typingSpeed: _typingSpeed,
  initialDelay: _initialDelay,
  deletingSpeed: _deletingSpeed,
  showCursor: _showCursor,
  hideCursorWhileTyping: _hideCursorWhileTyping,
  cursorCharacter: _cursorCharacter,
  cursorClassName: _cursorClassName,
  cursorBlinkDuration: _cursorBlinkDuration,
  variableSpeed: _variableSpeed,
  reverseMode: _reverseMode,
  ...props
}) => {
  const [currentTextIndex, setCurrentTextIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(!startOnVisible);
  const containerRef = useRef(null);
  const textRef = useRef(null);

  const textArray = useMemo(() => (Array.isArray(text) ? text : [text]), [text]);

  const getCurrentTextColor = () => {
    if (textColors.length === 0) return "inherit";
    return textColors[currentTextIndex % textColors.length];
  };

  useEffect(() => {
    if (!startOnVisible || !containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [startOnVisible]);

  useEffect(() => {
    if (!isVisible || textArray.length <= 1) return;

    let cancelled = false;
    let timerId = null;

    const scheduleNext = () => {
      timerId = setTimeout(() => {
        if (cancelled) return;

        const isLast = currentTextIndex === textArray.length - 1;
        if (!loop && isLast) return;

        if (onSentenceComplete) {
          onSentenceComplete(textArray[currentTextIndex], currentTextIndex);
        }

        const nextIndex = (currentTextIndex + 1) % textArray.length;
        const el = textRef.current;

        if (!el) {
          setCurrentTextIndex(nextIndex);
          return;
        }

        gsap.to(el, {
          rotateX: 90,
          opacity: 0,
          duration: 0.25,
          ease: "power2.in",
          onComplete: () => {
            if (cancelled) return;
            setCurrentTextIndex(nextIndex);
            gsap.fromTo(
              el,
              { rotateX: -90, opacity: 0 },
              {
                rotateX: 0,
                opacity: 1,
                duration: 0.32,
                ease: "power2.out",
              }
            );
          },
        });
      }, pauseDuration);
    };

    scheduleNext();

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [currentTextIndex, isVisible, loop, onSentenceComplete, pauseDuration, textArray]);

  return createElement(
    Component,
    {
      ref: containerRef,
      className: `text-type ${className}`,
      ...props,
    },
    <span
      ref={textRef}
      className="text-type__flip"
      style={{ color: getCurrentTextColor() }}
    >
      {textArray[currentTextIndex]}
    </span>
  );
};

export default TextType;
