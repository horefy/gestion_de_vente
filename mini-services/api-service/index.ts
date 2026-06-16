import { spawn } from 'child_process';

const pythonProcess = spawn('python3', ['manage.py', 'runserver', '0.0.0.0:3030', '--noreload'], {
  cwd: __dirname,
  stdio: 'inherit',
});

pythonProcess.on('close', (code) => {
  process.exit(code || 0);
});

process.on('SIGTERM', () => {
  pythonProcess.kill('SIGTERM');
});

process.on('SIGINT', () => {
  pythonProcess.kill('SIGINT');
});
