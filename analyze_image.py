from PIL import Image

def analyze_border(image_path):
    img = Image.open(image_path).convert("RGB")
    width, height = img.size
    print(f"Image size: {width}x{height}")
    
    # Check top row
    top_pixels = [img.getpixel((i, 0)) for i in range(min(10, width))]
    print(f"Top 10 pixels: {top_pixels}")
    
    # Check left column
    left_pixels = [img.getpixel((0, i)) for i in range(min(10, height))]
    print(f"Left 10 pixels: {left_pixels}")

if __name__ == "__main__":
    analyze_border(r"backend/model_training/updated_metrics/rag_latency_with_index.png")
