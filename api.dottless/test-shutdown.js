const { spawn } = require('child_process');

console.log('Starting server...');
const server = spawn('yarn', ['dev'], {
  cwd: process.cwd(),
  stdio: 'inherit',
  shell: true
});

// Wait 3 seconds then send SIGINT
setTimeout(() => {
  console.log('\nSending SIGINT to server...');
  server.kill('SIGINT');

  // Wait 5 seconds then check if process is still running
  setTimeout(() => {
    console.log('Checking if server is still running...');
    const check = spawn('netstat', ['-ano'], { stdio: 'pipe' });
    check.stdout.on('data', (data) => {
      const output = data.toString();
      if (output.includes(':3001')) {
        console.log('❌ Server is still running on port 3001');
        console.log('Port usage:', output.match(/TCP.*:3001.*LISTENING.*\d+/g));
      } else {
        console.log('✅ Server successfully shut down, port 3001 is free');
      }
    });
  }, 5000);
}, 3000);
