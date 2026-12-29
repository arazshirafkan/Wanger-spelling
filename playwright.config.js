const {defineConfig,devices}=require('@playwright/test');

module.exports=defineConfig({
  testDir:'tests/e2e',
  fullyParallel:true,
  retries:process.env.CI?1:0,
  reporter:process.env.CI?[['list'],['html',{outputFolder:'playwright-report',open:'never'}]]:'list',
  timeout:30_000,
  expect:{timeout:7_000},
  use:{
    baseURL:'http://localhost:8123',
    trace:'retain-on-failure',
    screenshot:'only-on-failure',
    video:'retain-on-failure'
  },
  projects:[
    {name:'chromium-desktop',use:{browserName:'chromium'}},
    {name:'firefox-desktop',use:{browserName:'firefox'}},
    {name:'webkit-desktop',use:{browserName:'webkit'}},
    {name:'pixel-7-chromium',use:{...devices['Pixel 7'],browserName:'chromium'}},
    {name:'iphone-13-webkit',use:{...devices['iPhone 13'],browserName:'webkit'}}
  ],
  webServer:{
    command:'npx http-server . -p 8123 -s',
    url:'http://localhost:8123',
    reuseExistingServer:!process.env.CI,
    timeout:30_000
  }
});
