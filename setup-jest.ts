import 'zone.js';
import 'zone.js/testing';
import { getPlatform } from '@angular/core';
import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';

// The Angular CLI Jest builder initializes the test platform before this file.
if (!getPlatform()) setupZoneTestEnv();

// Mock IntersectionObserver for Jest
class MockIntersectionObserver {
  constructor() {}
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(window, 'IntersectionObserver', {
  writable: true,
  configurable: true,
  value: MockIntersectionObserver,
});
Object.defineProperty(global, 'IntersectionObserver', {
  writable: true,
  configurable: true,
  value: MockIntersectionObserver,
});
