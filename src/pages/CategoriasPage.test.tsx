import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Category, Group } from '../domain/types'
import { DbError, PG_FK_VIOLATION } from '../api/errors'

const groups: Group[] = [
  { id: 'g2', name: 'Gastos vitales', kind: 'expense', sort_order: 1 },
  { id: 'g1', name: 'Ingresos', kind: 'income', sort_order: 0 },
  { id: 'g3', name: 'Vacío', kind: 'expense', sort_order: 2 },
]
const categories: Category[] = [
  { id: 'c1', group_id: 'g1', name: 'Nómina', icon: 'work', archived: false, sort_order: 0 },
  { id: 'c2', group_id: 'g2', name: 'Alquiler', icon: 'home', archived: false, sort_order: 0 },
  { id: 'c3', group_id: 'g2', name: 'Luz', icon: 'lightbulb', archived: false, sort_order: 1 },
  { id: 'c4', group_id: 'g2', name: 'Viejo', icon: null, archived: true, sort_order: 2 },
]

const m = vi.hoisted(() => ({
  upsertGroup: vi.fn(), deleteGroup: vi.fn(), upsertCategory: vi.fn(), deleteCategory: vi.fn(),
  reorderGroups: vi.fn(), reorderCategories: vi.fn(),
}))

vi.mock('../api/categories', () => ({
  useGroups: () => ({ data: groups, isLoading: false }),
  useCategories: () => ({ data: categories, isLoading: false }),
  useUpsertGroup: () => ({ mutateAsync: m.upsertGroup, isPending: false }),
  useDeleteGroup: () => ({ mutateAsync: m.deleteGroup, isPending: false }),
  useUpsertCategory: () => ({ mutateAsync: m.upsertCategory, isPending: false }),
  useDeleteCategory: () => ({ mutateAsync: m.deleteCategory, isPending: false }),
  useReorder: (table: string) => ({
    mutateAsync: table === 'category_groups' ? m.reorderGroups : m.reorderCategories, isPending: false,
  }),
}))

const { default: CategoriasPage } = await import('./CategoriasPage')

beforeEach(() => {
  Object.values(m).forEach((f) => f.mockReset().mockResolvedValue(undefined))
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})

const section = (name: string) => screen.getByRole('region', { name })
const row = (name: string) => screen.getByRole('listitem', { name })

describe('CategoriasPage', () => {
  it('muestra los grupos en orden con su tipo y oculta archivadas por defecto', () => {
    render(<CategoriasPage />)
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual(['Ingresos', 'Gastos vitales', 'Vacío'])
    expect(within(section('Ingresos')).getByText('Ingreso')).toBeInTheDocument()
    expect(within(section('Gastos vitales')).getByText('Gasto')).toBeInTheDocument()
    expect(screen.queryByRole('listitem', { name: 'Viejo' })).not.toBeInTheDocument()
  })

  it('sube una categoría intercambiando el orden', async () => {
    render(<CategoriasPage />)
    await userEvent.click(within(row('Luz')).getByRole('button', { name: 'Subir' }))
    expect(m.reorderCategories).toHaveBeenCalledWith(['c3', 'c2'])
  })

  it('baja un grupo', async () => {
    render(<CategoriasPage />)
    await userEvent.click(within(section('Ingresos')).getAllByRole('button', { name: 'Bajar' })[0])
    expect(m.reorderGroups).toHaveBeenCalledWith(['g2', 'g1', 'g3'])
  })

  it('mueve una categoría a otro grupo', async () => {
    render(<CategoriasPage />)
    await userEvent.selectOptions(within(row('Luz')).getByLabelText('Grupo'), 'g3')
    expect(m.upsertCategory).toHaveBeenCalledWith(expect.objectContaining({ id: 'c3', group_id: 'g3' }))
  })

  it('archiva una categoría', async () => {
    render(<CategoriasPage />)
    await userEvent.click(within(row('Luz')).getByRole('button', { name: 'Archivar' }))
    expect(m.upsertCategory).toHaveBeenCalledWith(expect.objectContaining({ id: 'c3', archived: true }))
  })

  it('renombra una categoría desde el modal', async () => {
    render(<CategoriasPage />)
    await userEvent.click(within(row('Luz')).getByRole('button', { name: 'Editar' }))
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.clear(dialog.getByLabelText('Nombre'))
    await userEvent.type(dialog.getByLabelText('Nombre'), 'Electricidad')
    await userEvent.click(dialog.getByRole('button', { name: 'Guardar' }))
    expect(m.upsertCategory).toHaveBeenCalledWith(expect.objectContaining({ id: 'c3', name: 'Electricidad', icon: 'lightbulb', group_id: 'g2' }))
  })

  it('al borrar una categoría con movimientos sugiere archivarla', async () => {
    m.deleteCategory.mockRejectedValue(new DbError('fk', PG_FK_VIOLATION))
    render(<CategoriasPage />)
    await userEvent.click(within(row('Luz')).getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByText('Tiene movimientos: archívala en su lugar')).toBeInTheDocument()
  })

  it('solo permite borrar grupos vacíos', async () => {
    render(<CategoriasPage />)
    expect(within(section('Gastos vitales')).getByRole('button', { name: 'Eliminar grupo' })).toBeDisabled()
    await userEvent.click(within(section('Vacío')).getByRole('button', { name: 'Eliminar grupo' }))
    expect(m.deleteGroup).toHaveBeenCalledWith('g3')
  })

  it('crea una categoría nueva en un grupo', async () => {
    render(<CategoriasPage />)
    await userEvent.click(within(section('Gastos vitales')).getByRole('button', { name: 'Nueva categoría' }))
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.type(dialog.getByLabelText('Nombre'), 'Gas')
    await userEvent.click(dialog.getByRole('button', { name: 'Guardar' }))
    expect(m.upsertCategory).toHaveBeenCalledWith({ name: 'Gas', icon: null, group_id: 'g2', sort_order: 3 })
  })

  it('crea un grupo nuevo', async () => {
    render(<CategoriasPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo grupo' }))
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.type(dialog.getByLabelText('Nombre'), 'Ahorro')
    await userEvent.selectOptions(dialog.getByLabelText('Tipo'), 'expense')
    await userEvent.click(dialog.getByRole('button', { name: 'Guardar' }))
    expect(m.upsertGroup).toHaveBeenCalledWith({ name: 'Ahorro', kind: 'expense', sort_order: 3 })
  })
})
