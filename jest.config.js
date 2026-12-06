export default {
  clearMocks: true,
  collectCoverage: true,
  collectCoverageFrom: [
    "src/*.js"
  ],
  coverageDirectory: "coverage/",
  coverageReporters: [
    "html",
  ],
  testEnvironment: "node",
  transform: {},
};
