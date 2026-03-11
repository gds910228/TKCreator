/**
 * 持久化日志工具 - 将日志存储到localStorage，页面刷新后仍然可见
 */

type LogLevel = 'info' | 'warn' | 'error' | 'debug'

interface LogEntry {
  timestamp: string
  level: LogLevel
  source: string
  message: string
  data?: any
}

const STORAGE_KEY = 'debug_logs'
const MAX_LOGS = 200  // 最多保存200条日志

class Logger {
  private logs: LogEntry[] = []

  private loadLogs(): void {
    if (typeof window === 'undefined') return
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        this.logs = JSON.parse(stored)
      }
    } catch (e) {
      console.error('[Logger] Failed to load logs from localStorage', e)
      this.logs = []
    }
  }

  private saveLogs(): void {
    if (typeof window === 'undefined') return
    try {
      // 只保留最近的MAX_LOGS条
      const trimmedLogs = this.logs.slice(-MAX_LOGS)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmedLogs))
    } catch (e) {
      console.error('[Logger] Failed to save logs to localStorage', e)
    }
  }

  private addLog(level: LogLevel, source: string, message: string, data?: any): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      source,
      message,
      data
    }

    this.logs.push(entry)
    this.saveLogs()

    // 同时输出到控制台
    const consoleMsg = `[${source}] ${message}`
    switch (level) {
      case 'error':
        console.error(consoleMsg, data || '')
        break
      case 'warn':
        console.warn(consoleMsg, data || '')
        break
      case 'debug':
        console.debug(consoleMsg, data || '')
        break
      default:
        console.log(consoleMsg, data || '')
    }
  }

  info(source: string, message: string, data?: any): void {
    this.addLog('info', source, message, data)
  }

  warn(source: string, message: string, data?: any): void {
    this.addLog('warn', source, message, data)
  }

  error(source: string, message: string, data?: any): void {
    this.addLog('error', source, message, data)
  }

  debug(source: string, message: string, data?: any): void {
    this.addLog('debug', source, message, data)
  }

  getLogs(): LogEntry[] {
    this.loadLogs()
    return [...this.logs]
  }

  clearLogs(): void {
    this.logs = []
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  // 导出日志为文本
  exportLogs(): string {
    const logs = this.getLogs()
    return logs.map(log => {
      const time = new Date(log.timestamp).toLocaleString('zh-CN')
      const dataStr = log.data ? `\n  Data: ${JSON.stringify(log.data, null, 2)}` : ''
      return `[${time}] [${log.level.toUpperCase()}] [${log.source}] ${log.message}${dataStr}`
    }).join('\n')
  }
}

export const logger = new Logger()

// 便捷函数
export const logInfo = (source: string, message: string, data?: any) => logger.info(source, message, data)
export const logWarn = (source: string, message: string, data?: any) => logger.warn(source, message, data)
export const logError = (source: string, message: string, data?: any) => logger.error(source, message, data)
export const logDebug = (source: string, message: string, data?: any) => logger.debug(source, message, data)
