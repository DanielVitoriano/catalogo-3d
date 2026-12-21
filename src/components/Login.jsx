import { useRef, useState } from 'react'
import { login } from '../apiSession'
import { enterApiMode } from '../features/navigation'

const inputStyle = 'w-full rounded-xl border border-slate-300 px-3 py-3 text-base font-normal text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none read-only:bg-slate-50'

export function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState(false)
  const [visible, setVisible] = useState(false)
  const request = useRef(null)
  const toggleLabel = visible ? 'Ocultar senha' : 'Mostrar senha'

  function cancel() {
    request.current?.abort()
  }

  async function submit(event) {
    event.preventDefault()
    if (request.current) return
    const form = event.currentTarget
    const username = form.elements.username.value.trim()
    if (!username) {
      setError('Informe seu usuário.')
      form.elements.username.focus()
      return
    }
    const controller = new AbortController()
    request.current = controller
    setVisible(false)
    setBusy(true)
    setError('')
    const timer = setTimeout(() => setSlow(true), 5000)
    try {
      await login(username, form.elements.password.value, controller.signal)
      if (controller.signal.aborted) return
      form.closest('dialog').close()
      enterApiMode()
    } catch (err) {
      if (controller.signal.aborted) return
      setError(err instanceof TypeError
        ? 'Não foi possível conectar ao servidor. Confira sua internet e tente novamente.'
        : err.message || 'Não foi possível entrar. Tente novamente.')
    } finally {
      clearTimeout(timer)
      request.current = null
      setBusy(false)
      setSlow(false)
    }
  }

  return <dialog id="api-login" aria-labelledby="login-title"
    className="m-auto w-[92vw] max-w-sm rounded-2xl p-6 shadow-xl backdrop:bg-slate-900/60"
    onCancel={cancel} onClose={event => {
      event.currentTarget.querySelector('form').reset()
      setVisible(false)
      setError('')
    }}>
    <form onSubmit={submit} onInput={() => setError('')} className="grid gap-5 text-sm text-slate-700">
      <h2 id="login-title" className="text-xl font-bold text-slate-900">Entrar no Modo Feira</h2>
      <label className="grid gap-1.5 font-semibold">Usuário
        <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
          className={inputStyle} readOnly={busy} required />
      </label>
      <div className="grid gap-1.5">
        <label className="font-semibold" htmlFor="login-password">Senha</label>
        <div className="relative">
          <input id="login-password" name="password" type={visible ? 'text' : 'password'}
            autoComplete="current-password" autoCapitalize="none" spellCheck={false}
            className={inputStyle + ' pr-14'} readOnly={busy} required />
          <button type="button" aria-label={toggleLabel} title={toggleLabel} disabled={busy}
            onClick={() => setVisible(value => !value)}
            className="absolute inset-y-1 right-1 w-11 grid place-items-center rounded-lg text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:opacity-40">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/>
              <circle cx="12" cy="12" r="3"/>
              {visible && <path d="M3 3l18 18"/>}
            </svg>
          </button>
        </div>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-rose-800">{error}</p>}
      <div className="grid grid-cols-[auto_1fr] gap-3">
        <button type="button" className="rounded-xl border border-slate-300 px-4 py-3 font-semibold hover:bg-slate-50"
          onClick={event => { cancel(); event.currentTarget.closest('dialog').close() }}>Cancelar</button>
        <button type="submit" disabled={busy}
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-wait disabled:bg-indigo-700">
          {busy && <span aria-hidden="true" className="h-4 w-4 rounded-full border-2 border-white border-t-transparent motion-safe:animate-spin"/>}
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
      </div>
      <p role="status" className={slow ? 'text-center text-slate-600' : 'sr-only'}>
        {slow ? 'O servidor está demorando para responder. Você pode aguardar ou cancelar.' : busy ? 'Verificando seu acesso…' : ''}
      </p>
    </form>
  </dialog>
}
