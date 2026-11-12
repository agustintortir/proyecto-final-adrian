import fs from 'fs';
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { env } from '../config/env';
import { LOGS_DIR } from '../config/paths';

/**
 * Logger central de la aplicación (winston).
 *
 * Escribe en backend/logs/:
 *  - error-AAAA-MM-DD.log    -> SOLO errores (nivel "error"), con stack, método, URL y userId.
 *  - combined-AAAA-MM-DD.log -> todo (requests HTTP, avisos, errores, info).
 * Los archivos rotan cada día y se conservan 14 días (winston-daily-rotate-file).
 * Formato JSON con timestamp: fácil de leer y de buscar.
 *
 * En desarrollo además muestra los logs coloreados en la consola.
 */
fs.mkdirSync(LOGS_DIR, { recursive: true });

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

const fileFormat = combine(timestamp(), errors({ stack: true }), json());

const consoleFormat = env.isProduction
  ? combine(timestamp(), errors({ stack: true }), json())
  : combine(
      colorize(),
      timestamp({ format: 'HH:mm:ss' }),
      errors({ stack: true }),
      printf(({ timestamp: time, level, message, stack, ...meta }) => {
        const extra = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
        const stackText = stack ? `\n${String(stack)}` : '';
        return `${String(time)} ${level}: ${String(message)}${extra}${stackText}`;
      }),
    );

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  transports: [
    new DailyRotateFile({
      dirname: LOGS_DIR,
      filename: 'error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxFiles: '14d',
      format: fileFormat,
    }),
    new DailyRotateFile({
      dirname: LOGS_DIR,
      filename: 'combined-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxFiles: '14d',
      format: fileFormat,
    }),
    new winston.transports.Console({
      format: consoleFormat,
      level: env.LOG_LEVEL,
      // En los tests (smoke) no ensuciamos la consola: los logs igual quedan en los archivos.
      silent: env.NODE_ENV === 'test',
    }),
  ],
});
