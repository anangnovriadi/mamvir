import { ContentSection } from '../components/content-section'
import { AppearanceForm } from './appearance-form'

export function SettingsAppearance() {
  return (
    <ContentSection
      flush
      title='Tampilan'
      desc='Atur tema dashboard. Perubahan langsung diterapkan.'
    >
      <AppearanceForm />
    </ContentSection>
  )
}
