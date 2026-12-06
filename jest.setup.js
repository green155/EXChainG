// AsyncStorage is a native module with no JS implementation under Jest; the
// package ships this mock for exactly that reason.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// @expo/vector-icons reaches expo-font, which eagerly requires expo-asset.
// That package is not in the tree, and does not need to be: Metro resolves
// the icon fonts for the real build, which ships them and renders them. Only
// Jest's resolver walks into it, so the gap is in the test environment rather
// than the app, and a stand-in icon is enough for a render test.
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Ionicons: ({ name, ...rest }) =>
      React.createElement(View, { accessibilityLabel: `icon:${name}`, ...rest }),
  };
});
