# Quick API test order

1. `POST /api/users` – create a user.
2. `GET /api/users` – see the user.
3. `DELETE /api/users/USER_ID` – soft delete it.
4. `GET /api/users` – confirm it is hidden.
5. `GET /api/users/admin/all/including-deleted` – confirm it is still stored.
6. `PATCH /api/users/USER_ID/restore` – restore it.
7. `GET /api/users` – confirm it is visible again.
8. `DELETE /api/users/USER_ID/permanent` – permanently remove it if needed.

All URLs use `http://localhost:3000/api/users` as the base.
