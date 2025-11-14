import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { sportFieldAPI, sportTypeAPI } from '../../utils/api';
import Loading from '../../components/Shared/Loading';
import toast from 'react-hot-toast';

export default function FacilitiesFieldsList() {
  const { facilityId } = useParams();
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [form, setForm] = useState({ fieldName: '', fieldType: '', rentalPrice: '', sportTypeId: '' });
  const [filesToUpload, setFilesToUpload] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);
  const [sportTypes, setSportTypes] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    const loadSportTypes = async () => {
      try {
        const st = await sportTypeAPI.getAll().catch(() => null);
        if (st && st.success && Array.isArray(st.data) && mounted) setSportTypes(st.data);
      } catch { /* ignore */ }
    };

    loadSportTypes();

    return () => { mounted = false; };
  }, []);

  const loadFields = useCallback(async (bypassCache = false) => {
    setLoading(true);
    try {
      // Use fresh endpoint to bypass client GET cache when explicitly requested or after mutations
      const res = bypassCache 
        ? await sportFieldAPI.getByFacilityFresh(facilityId).catch(() => null)
        : await sportFieldAPI.getByFacility(facilityId).catch(() => null);
      if (res && res.success && Array.isArray(res.data)) {
        setFields(res.data);
      } else {
        setFields([]);
        toast.error('Không thể tải danh sách sân');
      }
    } catch (err) {
      console.error('Error fetching fields for facility', err);
      toast.error('Lỗi khi tải dữ liệu sân');
    } finally {
      setLoading(false);
    }
  }, [facilityId]);

  useEffect(() => { loadFields(); }, [loadFields]);

  const openCreate = () => {
    setEditingField(null);
    setForm({ fieldName: '', fieldType: '', rentalPrice: '', sportTypeId: '', status: 'Available' });
    setShowModal(true);
  };

  const openEdit = (field) => {
    setEditingField(field);
    setForm({
      fieldName: field.FieldName || field.TenSan || '',
      fieldType: field.FieldType || field.LoaiSan || '',
      rentalPrice: field.RentalPrice || '',
      sportTypeId: field.SportTypeID || field.SportTypeId || '',
      status: field.Status || field.TrangThai || 'Available'
    });
    // reset file inputs when editing
    setFilesToUpload([]);
    setFilePreviews([]);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingField(null);
    setFilesToUpload([]);
    setFilePreviews([]);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!form.fieldName || !form.fieldType || !form.rentalPrice) {
      toast.error('Vui lòng điền tên, loại và giá thuê');
      return;
    }
    try {
      let createdOrUpdatedId = null;
      if (editingField) {
        await sportFieldAPI.update(editingField.FieldID, {
          fieldName: form.fieldName,
          fieldType: form.fieldType,
          rentalPrice: parseFloat(form.rentalPrice),
          sportTypeId: form.sportTypeId || null,
          status: form.status || 'Available'
        });
        createdOrUpdatedId = editingField.FieldID;
        toast.success('Cập nhật sân thành công');
      } else {
        const res = await sportFieldAPI.create(facilityId, {
          fieldName: form.fieldName,
          fieldType: form.fieldType,
          rentalPrice: parseFloat(form.rentalPrice),
          sportTypeId: form.sportTypeId || null,
          status: form.status || 'Available'
        });
        createdOrUpdatedId = res && res.data && (res.data.FieldID || res.data.SanID || res.data.id);
        toast.success('Tạo sân thành công');
      }

      // upload files if any selected
      if (filesToUpload && filesToUpload.length > 0 && createdOrUpdatedId) {
        try {
          await sportFieldAPI.uploadImages(createdOrUpdatedId, filesToUpload);
          toast.success('Tải hình ảnh lên thành công');
          // refresh list bypassing client GET cache so new images appear immediately
          const fresh = await sportFieldAPI.getByFacilityFresh(facilityId).catch(() => null);
          if (fresh && fresh.success && Array.isArray(fresh.data)) setFields(fresh.data);
          // also refresh editingField so modal (if left open) shows new images
          const freshField = await sportFieldAPI.getById(createdOrUpdatedId).catch(() => null);
          if (freshField && freshField.success && freshField.data) setEditingField(freshField.data);
        } catch (imgErr) {
          console.error('Upload images error', imgErr);
          toast.error('Có lỗi khi tải hình ảnh');
        }
      }

      closeModal();
      // Always bypass cache after mutation to show fresh data immediately
      await loadFields(true);
    } catch (err) {
      console.error('Save field error', err);
      toast.error('Lỗi khi lưu sân');
    }
  };

  const onFilesSelected = (e) => {
    const list = Array.from(e.target.files || []);
    // Only allow 1 image for sport field
    if (list.length > 0) {
      setFilesToUpload([list[0]]);
      const preview = URL.createObjectURL(list[0]);
      setFilePreviews([preview]);
    }
  };

  const removeSelectedPreview = () => {
    try { 
      if (filePreviews[0]) URL.revokeObjectURL(filePreviews[0]); 
    } catch (err) { 
      console.debug('revoke error', err); 
    }
    setFilesToUpload([]);
    setFilePreviews([]);
  };

  const handleDeleteExistingImage = async (image) => {
    if (!editingField) return;
    if (!window.confirm('Xác nhận xóa hình ảnh này?')) return;
    try {
      await sportFieldAPI.deleteImage(editingField.FieldID, image.MediaID || image.ImageID || image.id);
      toast.success('Xóa hình ảnh thành công');
      // reload field data to reflect deleted image
      const fresh = await sportFieldAPI.getById(editingField.FieldID).catch(() => null);
      if (fresh && fresh.success && fresh.data) {
        setEditingField(fresh.data);
      }
      // Also refresh the fields list with fresh data (bypass cache)
      await loadFields(true);
    } catch (err) {
      console.error('Delete image error', err);
      toast.error('Lỗi khi xóa hình ảnh');
    }
  };
  

  const handleDelete = async (field) => {
    if (!window.confirm('Bạn có chắc muốn xóa sân này?')) return;
    try {
      await sportFieldAPI.delete(field.FieldID);
      toast.success('Xóa sân thành công');
      // Refresh fields list with fresh data (bypass cache)
      await loadFields(true);
    } catch (err) {
      console.error('Delete field error', err);
      const msg = (err && err.message) ? err.message : 'Lỗi khi xóa sân';
      toast.error(msg);
    }
  };

  if (loading) return <Loading />;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Danh sách sân</h2>
          <div className="flex items-center gap-3">
            <button className="px-3 py-2 bg-green-600 text-white rounded" onClick={openCreate}>Thêm sân</button>
            <button className="px-3 py-2 border rounded text-sm" onClick={() => navigate(-1)}>Quay lại</button>
          </div>
        </div>

  <div className="bg-white rounded-lg shadow-sm p-6 relative overflow-visible">
          {fields.length === 0 ? (
            <div className="text-gray-600">Không có sân nào.</div>
          ) : (
            <div className="grid gap-4">
              {fields.map(f => {
                const fid = f.FieldID || f.SanID || f.id;
                const name = f.FieldName || f.TenSan || f.name || `#${fid}`;
                const typ = f.FieldType || f.LoaiSan || '';
                // Prefer Data (base64) or ImageUrl/URL when available
                const thumb = (f.images && f.images[0] && (f.images[0].Data || f.images[0].ImageUrl || f.images[0].URL)) || f.HinhAnh || null;
                return (
                  <div key={fid} className="flex items-center justify-between p-4 border rounded-lg hover:shadow-md transition-shadow bg-white">
                    <div className="flex items-center gap-4">
                              <div className="w-20 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0 border border-gray-100">
                                {thumb ? <img src={thumb} alt="" className="w-full h-full object-cover" /> : <img src={'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140" fill="%23E2E8F0"%3E%3Crect width="200" height="140" fill="%23E2E8F0"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="14" fill="%23718096"%3ENo Image%3C/text%3E%3C/svg%3E'} alt="no-image" className="w-full h-full object-cover" />}
                              </div>
                      <div>
                        <div className="font-semibold text-gray-800">{name}</div>
                        <div className="text-sm text-gray-500 mt-1">Loại: {typ}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button className="px-3 py-2 bg-indigo-600 text-white rounded shadow-sm hover:bg-indigo-700" onClick={() => navigate(`/owner/facilities/field/${fid}`)}>Xem</button>
                      <button className="px-3 py-2 border rounded text-sm" onClick={() => openEdit(f)}>Sửa</button>
                      <button className="px-3 py-2 border rounded text-sm text-red-600" onClick={() => handleDelete(f)}>Xóa</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Inline form card positioned at top-right on md+ screens */}
          {showModal && (
            <div className="md:absolute md:top-4 md:right-4 w-full md:w-96 bg-white rounded-lg shadow-lg p-4 border border-gray-200 z-40">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold">{editingField ? 'Sửa sân' : 'Thêm sân'}</h3>
                <button onClick={closeModal} className="text-gray-500 text-sm">Đóng</button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Tên sân</label>
                  <input name="fieldName" value={form.fieldName} onChange={handleChange} className="mt-1 block w-full border border-gray-200 rounded px-2 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Loại sân</label>
                  <input name="fieldType" value={form.fieldType} onChange={handleChange} className="mt-1 block w-full border border-gray-200 rounded px-2 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Giá thuê (VND)</label>
                  <input name="rentalPrice" value={form.rentalPrice} onChange={handleChange} type="number" className="mt-1 block w-full border border-gray-200 rounded px-2 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Môn thể thao</label>
                  {sportTypes && sportTypes.length > 0 ? (
                    <select name="sportTypeId" value={form.sportTypeId} onChange={handleChange} className="mt-1 block w-full border border-gray-200 rounded px-2 py-2">
                      <option value="">-- Chọn môn --</option>
                      {sportTypes.map(st => <option key={st.SportTypeID || st.id} value={st.SportTypeID || st.id}>{st.SportName || st.name}</option>)}
                    </select>
                  ) : (
                    <input name="sportTypeId" value={form.sportTypeId} onChange={handleChange} className="mt-1 block w-full border border-gray-200 rounded px-2 py-2" />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Trạng thái</label>
                  <select name="status" value={form.status} onChange={handleChange} className="mt-1 block w-full border border-gray-200 rounded px-2 py-2">
                    <option value="Available">Available</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mt-2">Hình ảnh</label>
                  
                  {/* Show new image preview if selected, otherwise show existing image */}
                  {filePreviews && filePreviews.length > 0 ? (
                    <div className="mt-2">
                      <div className="relative w-full h-48 border-2 border-dashed border-gray-300 rounded overflow-hidden bg-gray-50">
                        <img src={filePreviews[0]} alt="preview" className="w-full h-full object-cover" />
                        <button 
                          onClick={removeSelectedPreview} 
                          className="absolute top-2 right-2 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-700"
                          type="button"
                        >
                          ×
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Ảnh mới đã chọn (chưa lưu)</p>
                    </div>
                  ) : editingField && editingField.images && editingField.images.length > 0 ? (
                    <div className="mt-2">
                      {editingField.images.map((img, idx) => {
                        const src = typeof img === 'string' ? img : (img.URL || img.ImageUrl || img.Data || img.Image || img.url || img.Path || null);
                        return (
                          <div key={img.MediaID || img.ImageID || idx} className="relative w-full h-48 border rounded overflow-hidden bg-gray-100">
                            {src ? (
                              <img src={src} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <img src={'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140" fill="%23E2E8F0"%3E%3Crect width="200" height="140" fill="%23E2E8F0"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="14" fill="%23718096"%3ENo Image%3C/text%3E%3C/svg%3E'} alt="no-image" className="w-full h-full object-cover" />
                            )}
                            <button 
                              onClick={() => handleDeleteExistingImage(img)} 
                              className="absolute top-2 right-2 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-700"
                              type="button"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                      <p className="text-xs text-gray-500 mt-1">Ảnh hiện tại</p>
                    </div>
                  ) : (
                    <div className="mt-2 w-full h-48 border-2 border-dashed border-gray-300 rounded flex items-center justify-center bg-gray-50">
                      <p className="text-gray-400">Chưa có hình ảnh</p>
                    </div>
                  )}
                  
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={onFilesSelected} 
                    className="mt-2 text-sm" 
                  />
                  <p className="text-xs text-gray-500 mt-1">Chọn ảnh mới để thay thế</p>
                </div>

                <div className="flex justify-end gap-2">
                  <button className="px-3 py-2 border rounded" onClick={closeModal}>Hủy</button>
                  <button className="px-3 py-2 bg-indigo-600 text-white rounded" onClick={handleSubmit}>Lưu</button>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* Inline form card (shows inside page instead of overlay) */}
    </div>
  );
}

