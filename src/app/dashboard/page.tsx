import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import SignOutButton from './sign-out-button'

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: videos } = await supabase
    .from('videos')
    .select('*')
    .order('created_at', { ascending: false })

  const { data: storageFiles } = await supabase.storage
    .from('videos')
    .list(user.id, { limit: 200 })

  const existingPaths = new Set(
    (storageFiles || []).map(f => `${user.id}/${f.name}`)
  )

  const orphaned = (videos || []).filter(
    v => !existingPaths.has(v.file_path)
  )

  if (orphaned.length > 0) {
    await supabase
      .from('videos')
      .delete()
      .in('id', orphaned.map(v => v.id))
  }

  const availableVideos = (videos || []).filter(
    v => existingPaths.has(v.file_path)
  )

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">My Videos</h1>
        <div className="flex items-center gap-4">
          <Link
            href="/upload"
            className="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800"
          >
            Upload Video
          </Link>
          <SignOutButton />
        </div>
      </div>

      {!availableVideos || availableVideos.length === 0 ? (
        <p className="text-gray-500 text-center py-12">
          No videos yet. Upload your first video!
        </p>
      ) : (
        <div className="grid gap-6">
          {availableVideos.map((video) => {
            const { data: urlData } = supabase.storage
              .from('videos')
              .getPublicUrl(video.file_path)

            return (
              <div key={video.id} className="border rounded-lg overflow-hidden">
                <video
                  src={urlData.publicUrl}
                  controls
                  className="w-full aspect-video bg-black"
                />
                <div className="p-4">
                  <h2 className="font-semibold">{video.title}</h2>
                  {video.description && (
                    <p className="text-sm text-gray-600 mt-1">{video.description}</p>
                  )}
                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(video.created_at).toLocaleDateString()}{' '}
                    &middot;{' '}
                    {video.file_size
                      ? `${(video.file_size / (1024 * 1024)).toFixed(1)} MB`
                      : 'Unknown size'}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
