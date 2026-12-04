import 'exceljs'

declare module 'exceljs' {
    interface Workbook {
        addChart(type: string, options?: any): any
    }
    interface Worksheet {
        addChart(chart: any, range: string, options?: any): void
    }
}