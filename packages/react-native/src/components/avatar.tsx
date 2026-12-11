import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { initials, userColor, type User } from '@digital-kickoff-labs/nonono-jose-js'
import { Camera } from 'lucide-react-native'
import { colors } from '../theme'

type PortraitProps = { src: string | null; name: string; size: number; color: string; rounded?: boolean }

/** The photo, or the initials on `color`. */
export function Portrait({ src, name, size, color, rounded = false }: PortraitProps) {
  const box = { width: size, height: size, borderRadius: rounded ? size / 2 : 0 }
  if (src) return <Image source={{ uri: src }} accessibilityLabel={name} style={box} />
  return (
    <View style={[box, styles.initialsBox, { backgroundColor: color }]}>
      <Text style={[styles.initials, { fontSize: Math.max(10, size * 0.38) }]}>{initials(name)}</Text>
    </View>
  )
}

export function Avatar({ user, size }: { user: User; size: number }) {
  const color = userColor(user.id)
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
      <Portrait src={user.avatar} name={user.name} size={size} color={color} rounded />
    </View>
  )
}

const STACK_LIMIT = 5

/** Overlapping avatars of the people on the screen. The first, the signed-in user, opens a photo picker. */
export function AvatarStack({ users, onEdit }: { users: User[]; onEdit?: () => void }) {
  const unique = [...new Map(users.map((user) => [user.id, user])).values()]
  return (
    <View style={styles.stack}>
      {unique.slice(0, STACK_LIMIT).map((person, index) => (
        <View key={person.id} style={{ marginLeft: index ? -8 : 0 }}>
          {index === 0 && onEdit ? (
            <Pressable onPress={onEdit} accessibilityLabel={person.avatar ? 'Changer la photo' : 'Ajouter une photo'}>
              <Avatar user={person} size={30} />
              <View style={styles.cameraBadge}>
                <Camera color={colors.night} size={10} strokeWidth={2.5} />
              </View>
            </Pressable>
          ) : (
            <Avatar user={person} size={30} />
          )}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  initialsBox: { alignItems: 'center', justifyContent: 'center' },
  initials: { color: 'white', fontWeight: '700' },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 2, borderColor: 'white' },
  stack: { flexDirection: 'row', alignItems: 'center', marginRight: 4, paddingLeft: 4 },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
