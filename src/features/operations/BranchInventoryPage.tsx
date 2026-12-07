import { PageTabs, Tab } from '@/components/common/PageTabs'
import { CreateDrawer } from '@/components/common/Drawer'
import { useCallback, useState } from 'react'
import { useAppSelector } from '@/app/hooks'
import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'
import { Button } from '@/components/ui/button'
import { DataTable, ErrorBox, Field, Loading, Select, StateBadge, SuccessBox, TextInput, addDays, today, useAction } from '@/components/common/Kit'
import { useAsyncLoad } from '@/hooks/useAsyncLoad'
import { useLang } from '@/i18n/LanguageContext'
import { brewforgeApi, newIdempotencyKey } from '@/services/brewforgeApi'

export function BranchInventoryPage() {
  const { t } = useLang()
  const role = useAppSelector((s) => s.auth.user?.role)
  const isBranchMgr = role === 'BRANCH_MANAGER'
  const [branchId, setBranchId] = useState<string>('')

  const branchesLoader = useCallback(() => brewforgeApi.branches.list({ page: 1, size: 50 }), [])
  const branches = useAsyncLoad(branchesLoader, { items: [], page: 1, size: 50, total: 0 })

  const invLoader = useCallback(
    () => brewforgeApi.inventory.read(branchId ? Number(branchId) : undefined),
    [branchId],
  )
  const inv = useAsyncLoad<any>(invLoader, null)
  const action = useAction()

  const [lotForm, setLotForm] = useState({
    ingredientId: '',
    lotCode: `LOT-${today().replace(/-/g, '')}`,
    quantity: '500',
    receivedOn: today(),
    expiresOn: addDays(7),
    location: 'COUNTER',
  })
  const [assetForm, setAssetForm] = useState({
    equipmentClass: '',
    assetCode: '',
    location: 'BAR_COUNTER',
  })

  const data = inv.data
  const lots = data?.lots ?? []
  const assets = data?.assets ?? []
  const serving = data?.serving ?? []
  const ingredients = data?.ingredients ?? []
  const equipmentClasses: string[] = data?.equipmentClasses ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Kho nguyên liệu & Thiết bị chi nhánh', 'Branch Inventory & Equipment Assets')}
        description={t(
          'Theo dõi tồn kho theo lô (STORE/COUNTER), hạn sử dụng, thiết bị đang hoạt động và khả năng phục vụ từng món SOP tại quầy.',
          'Track stock lots (STORE/COUNTER), expiry dates, working bar equipment, and real-time drink serving readiness.',
        )}
        action={
          !isBranchMgr ? (
            <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">{t('Chọn chi nhánh (mặc định B01)', 'Select branch (default B01)')}</option>
              {branches.data.items.map((b: any) => (
                <option key={b.id} value={b.id}>{b.branchCode} · {b.name}</option>
              ))}
            </Select>
          ) : undefined
        }
      />

      <ErrorBox error={inv.error ?? action.error} />
      <SuccessBox message={action.message} />
      <Loading show={inv.loading && !data} text={t('Đang tải kho chi nhánh…', 'Loading branch inventory…')} />

      {data && (
        <>
      <PageTabs actions={<>
          {isBranchMgr && (
            <>
              <CreateDrawer label={t('Nhập lô nguyên liệu mới', 'Receive New Stock Lot')}>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label={t('Nguyên liệu', 'Ingredient')}>
                    <Select value={lotForm.ingredientId} onChange={(e) => setLotForm({ ...lotForm, ingredientId: e.target.value })}>
                      <option value="">—</option>
                      {ingredients.map((i: any) => (
                        <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t('Số lượng', 'Quantity')}>
                    <TextInput type="number" value={lotForm.quantity} onChange={(e) => setLotForm({ ...lotForm, quantity: e.target.value })} />
                  </Field>
                  <Field label={t('Vị trí', 'Location')}>
                    <Select value={lotForm.location} onChange={(e) => setLotForm({ ...lotForm, location: e.target.value })}>
                      <option value="COUNTER">COUNTER</option>
                      <option value="STORE">STORE</option>
                    </Select>
                  </Field>
                  <Field label={t('Hạn sử dụng', 'Expires On')}>
                    <TextInput type="date" value={lotForm.expiresOn} onChange={(e) => setLotForm({ ...lotForm, expiresOn: e.target.value })} />
                  </Field>
                  <Field label={t('Mã lô (Lot Code)', 'Lot Code')} className="md:col-span-2">
                    <TextInput value={lotForm.lotCode} onChange={(e) => setLotForm({ ...lotForm, lotCode: e.target.value })} />
                  </Field>
                </div>
                <Button
                  size="sm"
                  className="mt-3"
                  disabled={action.busy || !lotForm.ingredientId}
                  onClick={() => {
                    const selectedIng = ingredients.find((i: any) => String(i.id) === lotForm.ingredientId)
                    void action.run(
                      () =>
                        brewforgeApi.inventory.receiveLot({
                          ingredientId: Number(lotForm.ingredientId),
                          lotCode: lotForm.lotCode.trim() || `LOT-${Date.now()}`,
                          quantity: Number(lotForm.quantity),
                          unit: selectedIng?.unit ?? 'g',
                          receivedOn: lotForm.receivedOn,
                          expiresOn: lotForm.expiresOn,
                          location: lotForm.location,
                          commandKey: newIdempotencyKey(),
                        }),
                      t('Đã nhập lô nguyên liệu vào kho chi nhánh.', 'Stock lot received.'),
                      () => inv.reload(),
                    )
                  }}
                >
                  {t('Nhập kho', 'Receive Lot')}
                </Button>
              </CreateDrawer>

              <CreateDrawer label={t('Đăng ký thiết bị tại quầy', 'Register Branch Equipment Asset')}>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label={t('Nhóm thiết bị chuẩn', 'Equipment Class')}>
                    <Select value={assetForm.equipmentClass} onChange={(e) => setAssetForm({ ...assetForm, equipmentClass: e.target.value })}>
                      <option value="">—</option>
                      {equipmentClasses.map((ec) => (
                        <option key={ec} value={ec}>{ec}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t('Mã máy / Serial', 'Asset Code')}>
                    <TextInput value={assetForm.assetCode} onChange={(e) => setAssetForm({ ...assetForm, assetCode: e.target.value })} placeholder="EQ-B01-01" />
                  </Field>
                  <Field label={t('Vị trí quầy', 'Location')} className="md:col-span-2">
                    <TextInput value={assetForm.location} onChange={(e) => setAssetForm({ ...assetForm, location: e.target.value })} />
                  </Field>
                </div>
                <Button
                  size="sm"
                  className="mt-3"
                  disabled={action.busy || !assetForm.equipmentClass || !assetForm.assetCode.trim()}
                  onClick={() =>
                    void action.run(
                      () => brewforgeApi.inventory.addAsset(assetForm),
                      t('Đã thêm thiết bị tại chi nhánh.', 'Branch asset registered.'),
                      () => { setAssetForm({ ...assetForm, assetCode: '' }); inv.reload() },
                    )
                  }
                >
                  {t('Thêm thiết bị', 'Add Equipment')}
                </Button>
              </CreateDrawer>
            </>
          )}
      </>}>
      <Tab id="serving" label={t('Khả năng phục vụ', 'Serving readiness')} count={serving.length}>
          <Panel
            title={t(`Khả năng phục vụ đồ uống (${serving.length} món)`, `Drink Serving Readiness (${serving.length} drinks)`)}
            description={t('Đánh giá trực tiếp dựa trên tồn quầy COUNTER, thiết bị WORKING và tỷ lệ Barista đạt chứng chỉ.', 'Evaluated live from COUNTER stock, WORKING equipment assets, and certified barista coverage.')}
          >
            <DataTable
              rows={serving}
              rowKey={(s: any) => s.recipeId}
              empty={t('Chưa có món đang mở bán.', 'No live drinks at this branch.')}
              columns={[
                { header: t('Món', 'Drink'), cell: (s: any) => <span className="font-semibold">{s.name ?? s.recipeName}</span> },
                { header: t('Trạng thái phục vụ', 'Serving'), cell: (s: any) => <StateBadge value={s.canServe ? 'PASSED' : 'FAILED'} /> },
                {
                  header: t('Lý do / Cảnh báo', 'Reasons / Warnings'),
                  cell: (s: any) => (
                    <div className="space-y-0.5 text-xs">
                      {(s.reasons ?? []).slice(0, 2).map((r: string, idx: number) => (
                        <p key={idx} className="text-amber-300">{r}</p>
                      ))}
                      {(s.warnings ?? []).slice(0, 1).map((w: string, idx: number) => (
                        <p key={idx} className="text-muted-foreground">{w}</p>
                      ))}
                      {s.canServe && (!s.warnings || s.warnings.length === 0) && (
                        <span className="text-emerald-400">{t('Đủ nguyên liệu & thiết bị', 'Ready to serve')}</span>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </Panel>
      </Tab>


      <Tab id="lots" label={t('Tồn kho theo lô', 'Stock lots')} count={lots.length}>
            <Panel title={t(`Tồn kho theo lô (${lots.length})`, `Stock Lots (${lots.length})`)}>
              <DataTable
                rows={lots}
                rowKey={(l: any) => l.lot.id}
                empty={t('Chưa có lô nguyên liệu nào.', 'No stock lots yet.')}
                columns={[
                  { header: t('Nguyên liệu', 'Ingredient'), cell: (l: any) => l.ingredientName },
                  { header: t('Vị trí', 'Location'), cell: (l: any) => <StateBadge value={l.lot.location} /> },
                  { header: t('Tồn', 'Qty'), cell: (l: any) => `${l.lot.quantity} ${l.unit}` },
                  { header: 'HSD', cell: (l: any) => l.lot.expiresOn },
                  ...(isBranchMgr
                    ? [
                        {
                          header: t('Thao tác', 'Actions'),
                          cell: (l: any) =>
                            l.lot.location === 'STORE' && l.lot.quantity > 0 ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={action.busy}
                                onClick={() =>
                                  void action.run(
                                    () => brewforgeApi.inventory.replenishLot(l.lot.id, { quantity: Math.min(l.lot.quantity, 100), reason: 'Replenish bar counter', commandKey: newIdempotencyKey() }),
                                    t('Đã tiếp quầy COUNTER.', 'Replenished to COUNTER.'),
                                    () => inv.reload(),
                                  )
                                }
                              >
                                {t('Tiếp quầy', 'Replenish')}
                              </Button>
                            ) : (
                              '—'
                            ),
                        },
                      ]
                    : []),
                ]}
              />
            </Panel>
      </Tab>

      <Tab id="assets" label={t('Thiết bị', 'Equipment')} count={assets.length}>
            <Panel title={t(`Thiết bị tại chi nhánh (${assets.length})`, `Branch Equipment Assets (${assets.length})`)}>
              <DataTable
                rows={assets}
                rowKey={(a: any) => a.id}
                empty={t('Chưa đăng ký thiết bị nào.', 'No assets registered.')}
                columns={[
                  { header: t('Mã máy', 'Code'), cell: (a: any) => a.assetCode ?? a.code },
                  { header: t('Loại thiết bị', 'Class'), cell: (a: any) => a.equipmentClass },
                  { header: t('Trạng thái', 'Status'), cell: (a: any) => <StateBadge value={a.status === 'WORKING' ? 'ACTIVE' : 'FAILED'} /> },
                  ...(isBranchMgr
                    ? [
                        {
                          header: t('Chuyển trạng thái', 'Toggle'),
                          cell: (a: any) => (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={action.busy}
                              onClick={() =>
                                void action.run(
                                  () =>
                                    brewforgeApi.inventory.updateAssetStatus(a.id, {
                                      status: a.status === 'WORKING' ? 'BROKEN' : 'WORKING',
                                      reason: 'Updated from Branch Inventory UI',
                                    }),
                                  t('Đã cập nhật trạng thái thiết bị.', 'Equipment status updated.'),
                                  () => inv.reload(),
                                )
                              }
                            >
                              {a.status === 'WORKING' ? t('Báo hỏng', 'Mark Broken') : t('Đánh dấu hoạt động', 'Mark Working')}
                            </Button>
                          ),
                        },
                      ]
                    : []),
                ]}
              />
            </Panel>
      </Tab>
      </PageTabs>
        </>
      )}
    </div>
  )
}
