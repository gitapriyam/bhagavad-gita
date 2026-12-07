const { createCjsPreset } = require('jest-preset-angular/presets');

module.exports = {
  ...createCjsPreset({
    testEnvironment: 'jest-preset-angular/build/environments/jest-jsdom-env',
  }),
  setupFilesAfterEnv: ['<rootDir>/setup-jest.ts'],
  testMatch: ['**/tests/**/+(*.)+(spec).+(ts)'],
  moduleNameMapper: {
    '^@app/(.*)$': '<rootDir>/src/app/$1',
    '^@environments/(.*)$': '<rootDir>/src/environments/$1',
  },
  modulePathIgnorePatterns: ['<rootDir>/rf-venv/'],
  testPathIgnorePatterns: ['/node_modules/', '/api/'],
};
