Server berjalan di http://localhost:3000
POST /upload error: error: null value in column "id" of relation "upload_document" violates not-null constraint
    at D:\17. Belajar Programming\Latihan Programming\Project Bulk Upload FIle\node_modules\pg\lib\client.js:694:17
    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    at async file:///D:/17.%20Belajar%20Programming/Latihan%20Programming/Project%20Bulk%20Upload%20FIle/routes/routes.js:305:33 {
  length: 368,
  severity: 'ERROR',
  code: '23502',
  detail: 'Failing row contains (null, Pemda Saudi Arabia, QRIS MPM SNAP, integration-dd28f786-863e-456e-bd27-e04c6a044ac9, 2026-11-30 10:14:59.384307, 2026-11-30 10:14:59.384307, null, 8).',
  hint: undefined,
  position: undefined,
  internalPosition: undefined,
  internalQuery: undefined,
  where: undefined,
  schema: 'public',
  table: 'upload_document',
  column: 'id',
  dataType: undefined,
  constraint: undefined,
  file: 'execMain.c',
  line: '2219',
  routine: 'ReportNotNullViolationError'
}
