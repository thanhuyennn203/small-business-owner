const wait = () => new Promise((resolve) => setTimeout(resolve, 350));

// No server in mock mode: return a local preview URL. It works until the page reloads.
export async function uploadMockImage(file) {
  await wait();
  return { success: true, message: 'Image uploaded', data: { url: URL.createObjectURL(file) } };
}
