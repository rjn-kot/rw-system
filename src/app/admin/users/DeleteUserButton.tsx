'use client'

import { deleteUser } from './actions'

export default function DeleteUserButton({ id, email }: { id: string; email: string }) {
    return (
        <form
            action={async () => {
                if (confirm(`Удалить пользователя ${email}?`)) {
                    await deleteUser(id)
                }
            }}
            style={{ margin: 0 }}
        >
            <button type="submit" className="btn btn-danger">
                Удалить
            </button>
        </form>
    )
}