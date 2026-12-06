import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Whether the device asks for animation to be kept to a minimum.
 *
 * Android calls it "Remove animations" and iOS "Reduce Motion". People who
 * turn it on usually have a reason — motion sickness, vestibular disorders,
 * or simply finding movement hard to read — so a screen that animates
 * continuously is exactly what they switched off.
 */
export function useReduceMotion(): boolean | undefined {
  // Undefined until the preference has been read. The answer arrives a
  // promise later, and starting an animation in the meantime would give the
  // one person who asked for stillness a twitch before it stopped.
  const [reduced, setReduced] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    let alive = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (alive) setReduced(value);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
