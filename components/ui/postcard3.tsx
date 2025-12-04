import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";
import type { Post } from "../../lib/api";
import Heart from "./heart2";

export default function PostcardTitleOnly({ post }: { post: Post }) {
    return (
        <Link
            href={{ pathname: "/[id]", params: { id: post.id } }}
            asChild
        >
            <Pressable
                style={{
                    paddingVertical: 14,
                    paddingHorizontal: 12,
                    backgroundColor: "white",
                    position: "relative",
                    borderBottomWidth: 1,
                    borderBottomColor: "#eee",
                }}
            >
                {/* 좋아요 버튼 */}
                <Heart
                    postId={post.id}
                    postLiked={post.liked}
                    style={{
                        position: "absolute",
                        top: 12,
                        right: 10,
                        zIndex: 10,
                    }}
                />

                {/* 제목만 표시 */}
                <View>
                    <Text
                        style={{
                            fontWeight: "600",
                            fontSize: 17,
                            color: "black",
                        }}
                        numberOfLines={1}
                    >
                        {post.title.length > 25
                            ? post.title.substring(0, 25) + "..."
                            : post.title}
                    </Text>
                </View>
            </Pressable>
        </Link>
    );
}
