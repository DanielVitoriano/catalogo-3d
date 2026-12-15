import { useState } from 'react'
import { login } from '../apiSession'
import { enterApiMode } from '../features/navigation'

export function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    setError('')
    try {
      await login(form.elements.username.value.trim(), form.elements.password.value)
      form.closest('dialog').close()
      enterApiMode()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return <dialog id="api-login" className="m-auto rounded-xl p-6 shadow-xl" onCancel={e => { if (busy) e.preventDefault() }}
    onClose={e => { e.currentTarget.querySelector('form').reset(); setError('') }}>
    <form onSubmit={submit} className="grid gap-4">
      <h2 className="font-bold">Entrar no Modo Feira</h2>
      <label>Usuário <input name="username" autoComplete="username" className="border rounded p-1" required /></label>
      <label>Senha <input name="password" type="password" autoComplete="current-password" className="border rounded p-1" required /></label>
      {error && <p role="alert" className="text-rose-700">{error}</p>}
      <div className="flex justify-between"><button type="button" disabled={busy} onClick={e => e.target.closest('dialog').close()}>Cancelar</button>
      <button disabled={busy} className="bg-indigo-600 text-white rounded px-3 py-1">Entrar</button></div>
    </form>
  </dialog>
}
