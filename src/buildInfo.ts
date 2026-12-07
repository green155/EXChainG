/**
 * A human-readable mark for the build itself.
 *
 * The version in app.json answers "which release is this", which is a
 * different question from "which of the builds you were sent is installed".
 * Several builds can share a version while differing in exactly the behaviour
 * being discussed, and nothing on screen tells them apart — which is how a
 * fix and the build without it came to be indistinguishable on a phone.
 *
 * Bump this whenever a build goes out for someone to try.
 */
export const BUILD_LABEL = 'build 12';
