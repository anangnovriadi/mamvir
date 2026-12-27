import { ContentSection } from '../components/content-section'
import { DisplayForm } from './display-form'

export function SettingsDisplay() {
  return (
    <ContentSection
      title='Tampilan Layar'
      desc='Aktifkan atau nonaktifkan item untuk mengatur apa yang ditampilkan di aplikasi.'
    >
      <DisplayForm />
    </ContentSection>
  )
}
