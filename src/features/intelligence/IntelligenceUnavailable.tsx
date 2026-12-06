import { PageHeader } from '@/components/common/PageHeader'
import { Panel } from '@/components/common/Panel'

export function IntelligenceUnavailable({ kind }: { kind: 'finance' | 'sensory' }) {
  return <div className="page-in"><PageHeader title={kind === 'finance' ? 'Tài chính & dòng tiền' : 'Phân tích cảm quan'} description="Công cụ hỗ trợ phân tích và đề xuất." /><Panel title="Chức năng chưa khả dụng"><p role="status">Dịch vụ phân tích này chưa được hỗ trợ trong phiên bản hệ thống hiện tại.</p><p className="mt-3 text-muted-foreground">Chưa có kết quả phân tích hoặc đề xuất được lưu. Bạn có thể tiếp tục sử dụng các chức năng nghiệp vụ trong menu.</p></Panel></div>
}
