import { debugLogger } from '@/lib/debug'
import { Button } from '@/components/ui/button'

export default function DebugPage() {
  const logs = debugLogger.read()
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Debug Logs</h1>
        <div className="space-x-2">
          <Button variant="outline" onClick={() => window.location.reload()}>Reload</Button>
          <Button variant="destructive" onClick={() => { debugLogger.clear(); window.location.reload() }}>Clear</Button>
        </div>
      </div>
      <div className="bg-white rounded border p-3 max-h-[60vh] overflow-auto">
        {logs.length === 0 && (
          <p className="text-gray-600">Sem logs registrados.</p>
        )}
        {logs.map((l, idx) => (
          <div key={idx} className="text-sm border-b py-2">
            <div className="flex justify-between">
              <span className="font-mono text-gray-500">{l.ts}</span>
              <span className={
                l.level === 'error' ? 'text-red-600' : l.level === 'warn' ? 'text-yellow-600' : 'text-blue-600'
              }>{l.level.toUpperCase()}</span>
            </div>
            <div className="mt-1 font-semibold">{l.msg}</div>
            {l.data && (
              <pre className="mt-1 bg-gray-50 rounded p-2 overflow-auto text-xs">{JSON.stringify(l.data, null, 2)}</pre>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}