from PIL import Image, ImageChops

def is_black(pixel, threshold=10):
    return all(c <= threshold for c in pixel)

def is_white(pixel, threshold=245):
    return all(c >= threshold for c in pixel)

def get_content_bbox(img):
    width, height = img.size
    
    # Find top edge (skip black border)
    top = 0
    for y in range(height):
        line = [img.getpixel((x, y)) for x in range(0, width, 10)] # Sample every 10 pixels for speed
        if not all(is_black(p) for p in line):
            top = y
            break
            
    # Find bottom edge
    bottom = height
    for y in range(height - 1, -1, -1):
        line = [img.getpixel((x, y)) for x in range(0, width, 10)]
        if not all(is_black(p) for p in line):
            bottom = y + 1
            break
            
    # Find left edge
    left = 0
    for x in range(width):
        col = [img.getpixel((x, y)) for y in range(0, height, 10)]
        if not all(is_black(p) for p in col):
            left = x
            break
            
    # Find right edge
    right = width
    for x in range(width - 1, -1, -1):
        col = [img.getpixel((x, y)) for y in range(0, height, 10)]
        if not all(is_black(p) for p in col):
            right = x + 1
            break
            
    return (left, top, right, bottom)

def trim_whitespace(im):
    # Convert to RGB to ensure we can handle white correctly
    bg = Image.new("RGB", im.size, (255, 255, 255))
    diff = ImageChops.difference(im.convert("RGB"), bg)
    bbox = diff.getbbox()
    if bbox:
        return im.crop(bbox)
    return im

def process_image(image_path, output_path):
    img = Image.open(image_path).convert("RGB")
    
    # 1. Remove black border
    inner_bbox = get_content_bbox(img)
    # Give it a tiny 1px extra buffer to be sure the black line is gone
    inner_bbox = (inner_bbox[0]+1, inner_bbox[1]+1, inner_bbox[2]-1, inner_bbox[3]-1)
    img = img.crop(inner_bbox)
    
    # 2. Trim whitespace
    img = trim_whitespace(img)
    
    img.save(output_path)
    print(f"Saved processed image to {output_path}")

if __name__ == "__main__":
    image_path = r"backend/model_training/updated_metrics/rag_latency_with_index.png"
    output_path = r"backend/model_training/updated_metrics/rag_latency_with_index.png"
    process_image(image_path, output_path)
