/**
 * Two projects, split by what the code under test needs at runtime.
 *
 *  - "domain" runs the pure rate/format/chart/source logic on plain Node. No
 *    React Native, so it stays fast and free of native shims.
 *  - "native" uses the jest-expo preset for anything that touches React Native
 *    or a native module — components, and the persisted stores that talk to
 *    AsyncStorage.
 */
module.exports = {
  projects: [
    {
      displayName: 'domain',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/__tests__/domain/**/*.test.ts'],
      transform: {
        '^.+\\.[jt]sx?$': ['babel-jest', { caller: { platform: 'node', bundler: 'metro' } }],
      },
    },
    {
      displayName: 'native',
      preset: 'jest-expo',
      testMatch: ['<rootDir>/__tests__/native/**/*.test.ts?(x)'],
      setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
    },
  ],
  collectCoverageFrom: ['src/**/*.{ts,tsx}'],
};
