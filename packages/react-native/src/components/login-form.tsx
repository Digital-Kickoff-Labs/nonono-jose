import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { pickImageFile, useLoginForm, type Review } from '@digital-kickoff-labs/nonono-jose-client'
import { initials } from '@digital-kickoff-labs/nonono-jose-js'
import { colors, displayFont, ui, webStyle } from '../theme'
import { SmallButton } from './buttons'
import { useLayerFill } from './layer-fill'

export function LoginForm({ review, onDone }: { review: Review; onDone: () => void }) {
  const form = useLoginForm(review, onDone)
  const identity = form.step === 'identity'
  // A panel over the dock on the web; on a phone, the content of a dedicated screen.
  const fill = useLayerFill()

  return (
    <View style={fill ? styles.screen : [ui.panel, styles.panel]}>
      {!fill && <View pointerEvents="none" style={[styles.orb, webStyle({ filter: 'blur(32px)' })]} />}
      <Pressable onPress={() => identity && void form.choosePhoto(pickImageFile())} style={styles.photo}>
        <View style={[styles.ring, webStyle({ backgroundImage: 'linear-gradient(135deg, #3b82f6, #8b5cf6, #d946ef)' })]}>
          <View style={[styles.face, { backgroundColor: form.tint }]}>
            {form.avatar ? <Image source={{ uri: form.avatar }} style={styles.face} /> : <Text style={styles.initials}>{initials(form.name)}</Text>}
          </View>
        </View>
        <Text style={ui.muted}>{identity ? (form.avatar ? 'Changer la photo' : 'Photo optionnelle') : form.name.trim()}</Text>
      </Pressable>
      <Text style={displayFont(24)}>{identity ? 'Qui commente ?' : 'Le code est parti'}</Text>
      {!identity && <Text style={[ui.muted, styles.email]}>{form.email}</Text>}
      {identity ? (
        <>
          <TextInput placeholder="Nom" placeholderTextColor={colors.faint} autoComplete="name" value={form.name} onChangeText={form.setName} style={ui.input} />
          <TextInput
            placeholder="E-mail"
            placeholderTextColor={colors.faint}
            autoComplete="email"
            keyboardType="email-address"
            autoCapitalize="none"
            value={form.email}
            onChangeText={form.setEmail}
            style={ui.input}
          />
        </>
      ) : (
        <TextInput
          placeholder="000000"
          placeholderTextColor={colors.faint}
          autoComplete="one-time-code"
          keyboardType="number-pad"
          value={form.code}
          onChangeText={form.setCode}
          style={[ui.input, styles.code]}
          autoFocus
        />
      )}
      {form.error && <Text style={ui.error}>{form.error}</Text>}
      <View style={[ui.row, styles.actions]}>
        {!identity && <SmallButton onPress={form.changeEmail}>Changer d’e-mail</SmallButton>}
        <SmallButton primary disabled={form.busy || !form.complete} onPress={() => void form.submit()}>
          {identity ? 'Recevoir un code' : 'Valider'}
        </SmallButton>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { width: 320, padding: 20, gap: 12 },
  screen: { gap: 12 },
  orb: { position: 'absolute', top: -48, right: 0, width: 128, height: 128, borderRadius: 64, backgroundColor: 'rgba(245,208,254,0.7)' },
  photo: { alignItems: 'center', gap: 8 },
  ring: { padding: 3, borderRadius: 999, backgroundColor: '#8b5cf6' },
  face: { width: 84, height: 84, borderRadius: 42, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  initials: { color: 'white', fontSize: 30, fontWeight: '500' },
  email: { marginTop: -8 },
  code: { textAlign: 'center', fontSize: 18, fontWeight: '600', letterSpacing: 6 },
  actions: { justifyContent: 'flex-end' },
})
