import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import PageHeader from '@/Components/PageHeader';
import Modal from '@/Components/Modal';
import ConfirmModal from '@/Components/ConfirmModal';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Card } from '@/Components/ui/card';

export default function Rbac({
  roles = [],
  availableMenus = [],
  availableActions = [],
  availableRoles = ['owner', 'kasir'],
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const form = useForm({
    role: 'kasir',
    menu_names: [],
    action_names: [],
  });

  const openCreate = () => {
    setEditingRole(null);
    form.setData({
      role: 'kasir',
      menu_names: [],
      action_names: [],
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingRole(item.role);
    form.setData({
      role: item.role,
      menu_names: item.menu_names ?? [],
      action_names: item.action_names ?? [],
    });
    form.clearErrors();
    setModalOpen(true);
  };

  const toggleMenu = (name) => {
    const exists = form.data.menu_names.includes(name);
    form.setData(
      'menu_names',
      exists
        ? form.data.menu_names.filter((m) => m !== name)
        : [...form.data.menu_names, name]
    );
  };

  const toggleAllMenus = () => {
    form.setData(
      'menu_names',
      form.data.menu_names.length === availableMenus.length ? [] : [...availableMenus]
    );
  };

  const toggleAction = (name) => {
    const exists = form.data.action_names.includes(name);
    form.setData(
      'action_names',
      exists
        ? form.data.action_names.filter((a) => a !== name)
        : [...form.data.action_names, name]
    );
  };

  const toggleAllActions = () => {
    const allNames = availableActions.map((a) => a.name);
    form.setData(
      'action_names',
      form.data.action_names.length === allNames.length ? [] : allNames
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    form.post('/pengelolaan-rbac', {
      onSuccess: () => setModalOpen(false),
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    router.delete(`/pengelolaan-rbac/${deleteTarget.role}`, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  return (
    <div className="p-5 sm:p-6 space-y-5">
      <Head title="Hak Akses Role (RBAC)" />

      <PageHeader
        title="Hak Akses Role (RBAC)"
        subtitle="Kelola akses menu sidebar dan aksi operasional (CRUD & cetak nota) per role dalam satu tempat"
        actions={
          <Button onClick={openCreate} className="bg-[#00655A] hover:bg-[#158073]">
            <Plus className="w-4 h-4" />
            Atur Role RBAC
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {roles.length === 0 ? (
          <Card className="col-span-full p-10 text-center text-sm text-[#3E4946] border-[#D5DDD9]">
            <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-[#6E7976]/60" />
            Belum ada konfigurasi hak akses role.
          </Card>
        ) : (
          roles.map((item) => (
            <Card key={item.role} className="p-5 border-[#D5DDD9] flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#D5DDD9]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-[10px] bg-[#E7F3EF] text-[#00655A] flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-[#181D1B] capitalize">
                        Role: {item.role}
                      </h2>
                      <p className="text-xs text-[#3E4946]">
                        {item.menu_names.length} menu • {item.action_names.length} aksi
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => openEdit(item)}>
                      <Pencil className="w-3.5 h-3.5 text-[#00655A]" />
                      Edit
                    </Button>
                    {item.role !== 'owner' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-[#BA1A1A]" />
                      </Button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#3E4946] mb-2">
                    Akses Menu Sidebar
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.menu_names.length === 0 ? (
                      <span className="text-xs text-[#6E7976]">Tidak ada menu</span>
                    ) : (
                      item.menu_names.map((m) => (
                        <Badge key={m} className="bg-[#E7F3EF] text-[#00655A]">
                          {m}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#3E4946] mb-2">
                    Akses Aksi Operasional
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.action_names.length === 0 ? (
                      <span className="text-xs text-[#6E7976]">Tidak ada aksi</span>
                    ) : (
                      item.action_names.map((a) => (
                        <Badge key={a} className="bg-[#DFD5EE] text-[#6B21A8]">
                          {a}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRole ? `Edit Hak Akses Role: ${editingRole.toUpperCase()}` : 'Atur Hak Akses Role (RBAC)'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-[#181D1B] mb-1">Role</label>
            <select
              value={form.data.role}
              disabled={Boolean(editingRole)}
              onChange={(e) => form.setData('role', e.target.value)}
              className="w-full h-9 px-3 border border-[#D5DDD9] rounded-[8px] text-sm bg-white disabled:bg-[#F0F4F2] capitalize"
            >
              {availableRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            {form.errors.role && (
              <p className="mt-1 text-xs text-[#BA1A1A]">{form.errors.role}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Kolom 1: Menu Sidebar */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-[#181D1B]">
                  1. Akses Menu Sidebar
                </label>
                <button
                  type="button"
                  onClick={toggleAllMenus}
                  className="text-xs font-semibold text-[#00655A] hover:underline cursor-pointer"
                >
                  {form.data.menu_names.length === availableMenus.length
                    ? 'Hapus Semua'
                    : 'Pilih Semua'}
                </button>
              </div>
              <div className="space-y-1.5 max-h-72 overflow-y-auto p-3 bg-[#F6FAF8] rounded-[8px] border border-[#D5DDD9]">
                {availableMenus.map((name) => (
                  <label
                    key={name}
                    className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-[#D5DDD9] cursor-pointer hover:border-[#00655A]"
                  >
                    <input
                      type="checkbox"
                      checked={form.data.menu_names.includes(name)}
                      onChange={() => toggleMenu(name)}
                      className="rounded border-[#D5DDD9] text-[#00655A]"
                    />
                    <span className="text-sm text-[#181D1B]">{name}</span>
                  </label>
                ))}
              </div>
              {form.errors.menu_names && (
                <p className="mt-1 text-xs text-[#BA1A1A]">{form.errors.menu_names}</p>
              )}
            </div>

            {/* Kolom 2: Aksi Operasional */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-[#181D1B]">
                  2. Akses Aksi (CRUD &amp; Cetak)
                </label>
                <button
                  type="button"
                  onClick={toggleAllActions}
                  className="text-xs font-semibold text-[#00655A] hover:underline cursor-pointer"
                >
                  {form.data.action_names.length === availableActions.length
                    ? 'Hapus Semua'
                    : 'Pilih Semua'}
                </button>
              </div>
              <div className="space-y-1.5 p-3 bg-[#F6FAF8] rounded-[8px] border border-[#D5DDD9]">
                {availableActions.map((act) => (
                  <label
                    key={act.key}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg bg-white border border-[#D5DDD9] cursor-pointer hover:border-[#00655A]"
                  >
                    <input
                      type="checkbox"
                      checked={form.data.action_names.includes(act.name)}
                      onChange={() => toggleAction(act.name)}
                      className="rounded border-[#D5DDD9] text-[#00655A]"
                    />
                    <i className={`bi ${act.icon} ${act.color}`}></i>
                    <span className="text-sm text-[#181D1B]">{act.name}</span>
                  </label>
                ))}
              </div>
              {form.errors.action_names && (
                <p className="mt-1 text-xs text-[#BA1A1A]">{form.errors.action_names}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#D5DDD9]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={form.processing}
              className="bg-[#00655A] hover:bg-[#158073]"
            >
              {form.processing ? 'Menyimpan...' : 'Simpan Hak Akses'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Yakin ingin menghapus konfigurasi RBAC untuk role "${deleteTarget?.role}"?`}
      />
    </div>
  );
}
