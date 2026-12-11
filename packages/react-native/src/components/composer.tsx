import { useEffect, useRef, useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useComposer } from '@digital-kickoff-labs/nonono-jose-client'
import type { UploadFile } from '@digital-kickoff-labs/nonono-jose-js'
import { ImagePlus, Paperclip, Send, X } from 'lucide-react-native'
import { useDevice } from '../device'
import { colors, ui } from '../theme'
import { domElement } from '../web'
import { SmallButton } from './buttons'
import { useLayerFill } from './layer-fill'

type ComposerProps = {
  placeholder: string
  submitLabel: string
  onSubmit: (body: string, files: UploadFile[]) => Promise<void>
  onCancel?: () => void
  /** Files can be picked, or dropped on the web. */
  attachments?: boolean
  autoFocus?: boolean
}

export function Composer({ placeholder, submitLabel, onSubmit, onCancel, attachments = true, autoFocus = true }: ComposerProps) {
  const composer = useComposer(onSubmit)
  const device = useDevice()
  // The full-screen layer of iOS and Android: phone-sized text and touch targets.
  const fill = useLayerFill()
  const [focused, setFocused] = useState(false)
  const host = useRef<HTMLElement | null>(null)
  const latest = useRef(composer)
  latest.current = composer

  // react-native-web has no keyboard shortcut or drop props: listen on the DOM node.
  useEffect(() => {
    const node = host.current
    if (!node) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      void latest.current.submit()
    }
    const dragOver = (event: DragEvent) => {
      if (!attachments || !event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      latest.current.setDropping(true)
    }
    const dragLeave = () => latest.current.setDropping(false)
    const drop = (event: DragEvent) => {
      if (!attachments) return
      event.preventDefault()
      latest.current.setDropping(false)
      if (event.dataTransfer?.files.length) latest.current.addFiles(event.dataTransfer.files)
    }
    node.addEventListener('keydown', onKey)
    node.addEventListener('dragover', dragOver)
    node.addEventListener('dragleave', dragLeave)
    node.addEventListener('drop', drop)
    return () => {
      node.removeEventListener('keydown', onKey)
      node.removeEventListener('dragover', dragOver)
      node.removeEventListener('dragleave', dragLeave)
      node.removeEventListener('drop', drop)
    }
  }, [attachments])

  return (
    <View
      ref={(node) => {
        host.current = domElement(node)
      }}
      style={[ui.gap, composer.dropping && styles.dropping]}
    >
      <TextInput
        multiline
        autoFocus={autoFocus}
        placeholder={placeholder}
        placeholderTextColor={colors.faint}
        value={composer.body}
        onChangeText={composer.setBody}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[ui.input, styles.input, fill && styles.fillInput, focused && styles.focused]}
      />
      {composer.dropping && <Text style={styles.dropHint}>Déposez pour joindre au commentaire</Text>}
      {composer.files.length > 0 && (
        <View style={ui.wrap}>
          {composer.files.map((file, index) => (
            <View key={`${file.name}-${file.size}-${index}`} style={ui.chip}>
              <Paperclip color={colors.chipText} size={11} />
              <Text style={ui.chipText} numberOfLines={1}>
                {file.name}
              </Text>
              <Pressable accessibilityLabel={`Retirer ${file.name}`} onPress={() => composer.removeFile(index)}>
                <X color={colors.faint} size={11} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
      {composer.error && <Text style={ui.error}>{composer.error}</Text>}
      <View style={ui.spread}>
        <View style={ui.row}>
          {attachments && (
            <>
              <Pressable accessibilityLabel="Joindre un fichier" onPress={() => void composer.attach(device.pickFiles())} style={fill ? styles.fillIcon : ui.iconGhost}>
                <Paperclip color={colors.muted} size={fill ? 20 : 14} />
              </Pressable>
              {device.pickImages && (
                <Pressable accessibilityLabel="Joindre une capture d’écran ou une photo" onPress={() => void composer.attach(device.pickImages!())} style={fill ? styles.fillIcon : ui.iconGhost}>
                  <ImagePlus color={colors.muted} size={fill ? 21 : 15} />
                </Pressable>
              )}
            </>
          )}
          {Platform.OS === 'web' && !fill && <Text style={styles.shortcut}>Ctrl+Entrée</Text>}
        </View>
        <View style={ui.row}>
          {onCancel && (
            <SmallButton large={fill} onPress={onCancel}>
              Annuler
            </SmallButton>
          )}
          <SmallButton primary large={fill} disabled={!composer.ready || composer.busy} onPress={() => void composer.submit()}>
            <Send color="white" size={fill ? 16 : 13} />
            {composer.busy ? 'Envoi…' : submitLabel}
          </SmallButton>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  input: { minHeight: 76, textAlignVertical: 'top' },
  fillInput: { minHeight: 48, maxHeight: 160, fontSize: 16, lineHeight: 22, paddingVertical: 12 },
  fillIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  focused: { borderColor: colors.focus },
  dropping: { borderRadius: 16, borderWidth: 2, borderColor: colors.dropRing },
  dropHint: { color: colors.blue, fontSize: 12, fontWeight: '500' },
  shortcut: { color: colors.faint, fontSize: 10, fontWeight: '500', letterSpacing: 0.4 },
})
