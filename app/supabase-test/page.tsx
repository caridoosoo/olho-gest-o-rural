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
      <div className="flex flex-col items-center justify-center py-12 text-olho-clay-600 bg-olho-sage-200/30 rounded-lg border border-olho-line p-6">
        <AlertCircle className="h-10 w-10 mb-4 text-olho-clay-600" />
        <h3 className="text-lg font-semibold mb-2">Erro de Conexão</h3>
        <p className="text-sm text-center max-w-md text-olho-clay-600">{error.message}</p>
      </div>
    )
  }

  if (!todos || todos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-olho-ink-600 bg-olho-paper-50 rounded-lg border border-olho-line border-dashed">
        <Database className="h-10 w-10 mb-4 text-olho-line" />
        <h3 className="text-lg font-medium text-olho-ink-900 mb-1">Nenhum registro</h3>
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
          className="p-4 bg-olho-paper-50 border border-olho-line rounded-md shadow-xs hover:shadow-sm transition-shadow flex items-center justify-between group"
        >
          <span className="font-medium text-olho-ink-900">{todo.name || 'Sem nome'}</span>
          <span className="text-xs text-olho-ink-600 font-mono bg-olho-paper-100 px-2 py-1 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity">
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
        <div key={i} className="p-4 bg-olho-paper-50 border border-olho-line rounded-md shadow-xs flex items-center justify-between">
          <Skeleton className="h-5 w-1/3 bg-olho-line" />
          <Skeleton className="h-5 w-12 bg-olho-line" />
        </div>
      ))}
    </div>
  )
}

export default function Page() {
  return (
    <div className="min-h-screen bg-olho-paper-100 p-6 md:p-12">
      <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
        <header className="pb-5 border-b border-olho-line">
          <h1 className="text-2xl font-semibold text-olho-ink-900 mb-2">Conexão Supabase</h1>
          <p className="text-olho-ink-600 text-sm">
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
