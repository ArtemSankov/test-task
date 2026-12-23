import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => {
  const port = Number(process.env.PORT || 3001);

  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`PORT is not a valid port: ${process.env.PORT}`);
  }

  return { port };
});
