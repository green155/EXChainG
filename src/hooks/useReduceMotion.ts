import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Whether the device asks for animation to be kept to a minimum.
 *
 * Android calls it "Remove animations" and iOS "Reduce Motion". People who
 * turn it on usually have a reason — motion sickness, vestibular disorders,
 * or simply finding movement hard to read — so a screen that animates
 * without stopping is exactly what they switched off.
 *
 * Starts at false, and only ever turns true because the system said so. An
 * earlier version withheld the answer until the read resolved, so that nobody
 * got a twitch before the animation stopped; when the read did not resolve,
 * nothing ever animated for anyone. Failing to learn the preference has to
 * mean "carry on", because the cost of guessing wrong that way is a few
 * hundred milliseconds of movement, and the cost the other way is a feature
 * that silently never runs.
 */
export function useReduceMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let alive = true;
    const apply = (value: boolean) => {
      if (alive) setReduced(Boolean(value));
    };

    AccessibilityInfo.isReduceMotionEnabled()
      .then(apply)
      // Nothing to report and nothing to do: the default already animates.
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', apply);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
