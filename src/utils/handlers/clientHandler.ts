import { AxiosError } from "axios";
import { ZodError } from "zod";
import { toastSuccess, toastError, toastWarning, toastInfo } from "@/utils/toast.util";
import { ERROR_MESSAGES } from "@/constants/error-messages.constant";

interface HandlerOptions {
  logToConsole?: boolean;
  showToast?: boolean;
  messagePrefix?: string;
  defaultMessage?: string;
  toastOptions?: { description?: string; duration?: number };
}

function normalizeError(error: unknown): Error {
  if (error instanceof ZodError) {
    return new Error(ERROR_MESSAGES.FORM_VALIDATION);
  }
  if (error instanceof AxiosError) {
    if (!error.response) {
      return new Error("No se pudo establecer la conexión. Intentá nuevamente.");
    }
    return new Error(ERROR_MESSAGES.UNKNOWN_ERROR);
  }
  return new Error(ERROR_MESSAGES.UNKNOWN_ERROR);
}

export function clientErrorHandler(
  error: unknown,
  callback: () => void = () => undefined,
  {
    logToConsole = false,
    showToast = true,
    messagePrefix = "",
    defaultMessage = ERROR_MESSAGES.UNKNOWN_ERROR,
    toastOptions = {},
  }: HandlerOptions = {}
): void {
  const normalizedError = normalizeError(error);
  if (logToConsole) {
    console.error(normalizedError.name);
  }
  if (showToast) {
    const displayMessage = normalizedError.message || defaultMessage;
    toastError(`${messagePrefix}${displayMessage}`, toastOptions);
  }
  callback();
}

export function clientSuccessHandler(
  message: string,
  callback: () => void = () => undefined,
  { logToConsole = false, showToast = true, messagePrefix = "", toastOptions = {} }: Omit<HandlerOptions, "defaultMessage"> = {}
): void {
  if (logToConsole) {
    console.info(message);
  }
  if (showToast) {
    toastSuccess(`${messagePrefix}${message}`, toastOptions);
  }
  callback();
}

export function clientWarningHandler(
  message: string,
  callback: () => void = () => undefined,
  { logToConsole = false, showToast = true, messagePrefix = "", toastOptions = {} }: Omit<HandlerOptions, "defaultMessage"> = {}
): void {
  if (logToConsole) {
    console.warn(message);
  }
  if (showToast) {
    toastWarning(`${messagePrefix}${message}`, toastOptions);
  }
  callback();
}

export function clientInfoHandler(
  message: string,
  callback: () => void = () => undefined,
  { logToConsole = false, showToast = true, messagePrefix = "", toastOptions = {} }: Omit<HandlerOptions, "defaultMessage"> = {}
): void {
  if (logToConsole) {
    console.info(message);
  }
  if (showToast) {
    toastInfo(`${messagePrefix}${message}`, toastOptions);
  }
  callback();
}

export default clientErrorHandler;
