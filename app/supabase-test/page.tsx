import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, Database } from 'lucide-react'

async function TodoList() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: todos, error } = await supabase.from('todos').select()

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-perigo-600 bg-perigo-50 rounded-lg border border-perigo-100 p-6">
        <AlertCircle className="h-10 w-10 mb-4 text-perigo-500" />
        <h3 className="text-lg font-semibold mb-2">Erro de Conexão</h3>
        <p className="text-sm text-center max-w-md text-perigo-600">{error.message}</p>
      </div>
    )
  }

  if (!todos || todos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-cinza-500 bg-creme-50 rounded-lg border border-cinza-borda border-dashed">
        <Database className="h-10 w-10 mb-4 text-cinza-300" />
        <h3 className="text-lg font-medium text-cinza-900 mb-1">Nenhum registro</h3>
        <p className="text-sm text-center max-w-sm">
          A conexão foi bem sucedida, mas não há dados na tabela.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {todos.map((todo) => (
        <div 
          key={todo.id} 
          className="p-4 bg-surface-card border border-cinza-borda rounded-md shadow-xs hover:shadow-sm transition-shadow flex items-center justify-between group"
        >
          <span className="font-medium text-cinza-900">{todo.name || 'Sem nome'}</span>
          <span className="text-xs text-cinza-400 font-mono bg-creme-100 px-2 py-1 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity">
            {todo.id}
          </span>
        </div>
      ))}
    </div>
  )
}

function TodoListSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="p-4 bg-surface-card border border-cinza-borda rounded-md shadow-xs flex items-center justify-between">
          <Skeleton className="h-5 w-1/3 bg-cinza-200" />
          <Skeleton className="h-5 w-12 bg-cinza-200" />
        </div>
      ))}
    </div>
  )
}

export default function Page() {
  return (
    <div className="min-h-screen bg-surface-canvas p-6 md:p-12">
      <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
        <header className="pb-5 border-b border-cinza-borda">
          <h1 className="text-2xl font-semibold text-cinza-900 mb-2">Conexão Supabase</h1>
          <p className="text-cinza-600 text-sm">
            Verificando o estado do banco e a tabela de testes.
          </p>
        </header>
        
        <main>
          <Suspense fallback={<TodoListSkeleton />}>
            <TodoList />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
