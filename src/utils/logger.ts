// utils/logger.ts
export const logger = {
  log: (message: string, data?: any) => {
    if (__DEV__) {
      console.log(message, data);
    }
    // In production, you might want to send logs to a service
  },
  error: (message: string, error?: any) => {
    if (__DEV__) {
      console.error(message, error);
    }
    // Send error to analytics service in production
  },
};
