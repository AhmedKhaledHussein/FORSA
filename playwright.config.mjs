import {defineConfig,devices} from '@playwright/test';

export default defineConfig({
  // Use a loopback alias outside DEV_HOST so the production-built worker exercises its static/offline cache.
  testDir:'./e2e',
  fullyParallel:true,
  workers:2,
  retries:0,
  timeout:120000,
  use:{
    ...devices['Desktop Chrome'],
    baseURL:'http://127.0.0.3:3179',
    serviceWorkers:'allow',
    trace:'retain-on-failure'
  },
  webServer:{
    command:'npm run start -- --hostname 127.0.0.3 --port 3179',
    url:'http://127.0.0.3:3179',
    timeout:120000,
    reuseExistingServer:!process.env.CI
  },
  reporter:[['list'],['html',{open:'never'}]]
});
