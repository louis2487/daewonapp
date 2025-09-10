import { Link } from "expo-router";
import { useEffect, useState } from "react";
import { Dimensions, Image, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { Card } from "react-native-paper";
import type { Post } from "../../lib/api";
import WorkIdPicker from "../workIdPicker";
import NaverMap from "./navermap";
const screenWidth = Dimensions.get("window").width;

export default function Postcard_detail({ post }: { post: Post }) {
  const [showWorkModal, setShowWorkModal] = useState(false);


  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff", paddingBottom: 50 }}>
      <ScrollView>
        <Link href={{ pathname: "/[id]", params: { id: post.id } }} asChild>
          <Pressable style={{ flex: 1, borderBottomWidth: 1, borderColor: "#eee", backgroundColor: "#fff", padding: 12 }}>
            <View style={{ flexDirection: "row", marginBottom: 4, justifyContent: "space-between" }}>
              <Text style={{ fontWeight: "600" }}>{post.author.username}</Text>
              <Text style={{ color: "#666", fontSize: 12 }}>{new Date(post.created_at).toLocaleString()}</Text>
            </View>

            <Text style={{ fontSize: 16 }}>{post.title}</Text>

            {post.image_url && (
              <DynamicImage uri={post.image_url} />
            )}

            <Card mode="elevated" style={{ borderRadius: 16, overflow: "hidden", backgroundColor:"#fff" }}>
            <Card.Title title="사업지 주소" />
              <Card.Content><Text style={{ fontSize: 14, marginTop: 30, marginBottom: 30 }}>{post.agency_call}</Text>
              </Card.Content></Card>


            <Text style={{ fontSize: 14, marginTop: 30, marginBottom: 30 }}>{post.content}</Text>


            <NaverMap
              title=""
              placeholder="근무지 주소"
              address={post.workplace_address}
              lat={post.workplace_lat}
              lng={post.workplace_lng}
              onOpenModal={() => setShowWorkModal(true)} />


            <View style={{ marginTop: 20, backgroundColor: "#fff", borderRadius: 12, padding: 16, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 6 }}>
              <Text style={{ fontWeight: "bold", marginBottom: 8 }}>회사 정보</Text>
              {post.company_developer && <Text>시행사: {post.company_developer}</Text>}
              {post.company_constructor && <Text>시공사: {post.company_constructor}</Text>}
              {post.company_trustee && <Text>신탁사: {post.company_trustee}</Text>}
              {post.company_agency && <Text>대행사: {post.company_agency}</Text>}
            </View>

            <WorkIdPicker
              visible={showWorkModal}
              onClose={() => setShowWorkModal(false)}
              clientId="eifczgze0p"
              initial={{
                 address: post.workplace_address || "",
                 lat: post.workplace_lat, 
                 lng: post.workplace_lng,
                 zoom: 15
                }}
            />

          </Pressable>
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}

function DynamicImage({ uri }: { uri: string }) {
  const [height, setHeight] = useState(200);

  useEffect(() => {
    Image.getSize(uri, (width, height) => {
      const scale = screenWidth / width;
      setHeight(height * scale);
    });
  }, [uri]);

  return (
    <Image
      source={{ uri }}
      style={{
        width: screenWidth,
        height,
        marginTop: 15,
        borderRadius: 12,
        resizeMode: "cover",
        alignSelf: "center"
      }}
    />
  );
}