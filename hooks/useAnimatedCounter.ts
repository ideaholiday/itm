import { useState, useEffect, useRef } from 'react';

/**
 * Animated counter hook — counts up from 0 to target value.
 * Uses easeOutExpo for a premium feel.
 */
export function useAnimatedCounter(target: number, duration: number = 1200, startOnMount: boolean = true): number {
    const [value, setValue] = useState(0);
    const startTime = useRef<number | null>(null);
    const rafId = useRef<number>(0);

    useEffect(() => {
        if (!startOnMount || target === 0) {
            setValue(target);
            return;
        }

        startTime.current = null;
        const animate = (timestamp: number) => {
            if (!startTime.current) startTime.current = timestamp;
            const elapsed = timestamp - startTime.current;
            const progress = Math.min(elapsed / duration, 1);
            // easeOutExpo
            const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
            setValue(Math.round(eased * target));
            if (progress < 1) {
                rafId.current = requestAnimationFrame(animate);
            }
        };

        rafId.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(rafId.current);
    }, [target, duration, startOnMount]);

    return value;
}

/**
 * Animated currency formatter
 */
export function useAnimatedCurrency(target: number, currency: string = '₹', duration: number = 1200): string {
    const animated = useAnimatedCounter(target, duration);
    return `${currency} ${animated.toLocaleString()}`;
}
